<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__ . '/../../model/Database.php';
require_once __DIR__ . '/../../helper/PushNotificationHelper.php';

header('Content-Type: application/json');

class BuyerAuctionController {
    private $pdo;

    public function __construct() {
        $db = new Database();
        $this->pdo = $db->connect();
    }

    private function autoEndExpiredAuctions(): void {
        try {
            // Get all active auctions yang sudah expired
            $stmt = $this->pdo->prepare("
                SELECT a.auction_id, a.product_id, a.quantity
                FROM auctions a
                WHERE a.status = 'active' 
                  AND a.end_time <= NOW()
                LIMIT 10
            ");
            $stmt->execute();
            $expiredAuctions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
            foreach ($expiredAuctions as $auction) {
                $this->endExpiredAuction($auction['auction_id']);
            }
        } catch (Exception $e) {
            error_log("Auto-end error: " . $e->getMessage());
        }
    }

    private function endExpiredAuction(int $auctionId): void {
        try {
            $this->pdo->beginTransaction();
    
            // Get highest bidder
            $winnerStmt = $this->pdo->prepare('
                SELECT bidder_id, bid_amount 
                FROM auction_bids 
                WHERE auction_id = :auction_id
                ORDER BY bid_amount DESC, bid_time ASC
                LIMIT 1
            ');
            $winnerStmt->execute([':auction_id' => $auctionId]);
            $winner = $winnerStmt->fetch(PDO::FETCH_ASSOC);
    
            if (!$winner) {
                // No bids, just end auction
                $updateStmt = $this->pdo->prepare("
                    UPDATE auctions SET status = 'ended', end_time = NOW() 
                    WHERE auction_id = :auction_id
                ");
                $updateStmt->execute([':auction_id' => $auctionId]);
                $this->pdo->commit();
                return;
            }
    
            // Get auction details
            $auctionStmt = $this->pdo->prepare('
                SELECT a.*, p.store_id 
                FROM auctions a 
                JOIN product p ON a.product_id = p.product_id 
                WHERE a.auction_id = :auction_id
            ');
            $auctionStmt->execute([':auction_id' => $auctionId]);
            $auction = $auctionStmt->fetch(PDO::FETCH_ASSOC);
    
            // End auction with winner
            $updateStmt = $this->pdo->prepare('
                UPDATE auctions 
                SET status = \'ended\', winner_id = :winner_id, end_time = NOW()
                WHERE auction_id = :auction_id
            ');
            $updateStmt->execute([
                ':winner_id' => $winner['bidder_id'],
                ':auction_id' => $auctionId
            ]);
    
            // Create order for winner (approved, tapi belum transfer uang)
            $this->createOrderForWinner($auction, $winner);

            // Send win notification to winner
            $this->sendWinNotification($winner['bidder_id'], $auction, $winner['bid_amount']);

            $this->pdo->commit();
            $this->emitAuctionEnded($auctionId, $auction['product_id'], $winner['bidder_id'] ?? null);
            error_log("Auction $auctionId auto-ended with winner");
    
        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            error_log("End auction error: " . $e->getMessage());
        }
    }

    private function createOrderForWinner(array $auction, array $winner): void {
        // Get buyer address
        $buyerStmt = $this->pdo->prepare('SELECT address FROM "user" WHERE user_id = :user_id');
        $buyerStmt->execute([':user_id' => $winner['bidder_id']]);
        $buyer = $buyerStmt->fetch(PDO::FETCH_ASSOC);
    
        $totalPrice = (int)$winner['bid_amount'];
    
        // Create order dengan status approved (auto-approved untuk auction)
        $orderStmt = $this->pdo->prepare('
            INSERT INTO "order" (buyer_id, store_id, total_price, shipping_address, status, created_at, confirmed_at)
            VALUES (:buyer_id, :store_id, :total_price, :address, \'approved\', NOW(), NOW())
            RETURNING order_id
        ');
        $orderStmt->execute([
            ':buyer_id' => $winner['bidder_id'],
            ':store_id' => $auction['store_id'],
            ':total_price' => $totalPrice,
            ':address' => $buyer['address']
        ]);
        $orderId = $orderStmt->fetchColumn();
    
        // Create order item
        $itemStmt = $this->pdo->prepare('
            INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
            VALUES (:order_id, :product_id, :quantity, :price, :subtotal)
        ');
        $itemStmt->execute([
            ':order_id' => $orderId,
            ':product_id' => $auction['product_id'],
            ':quantity' => $auction['quantity'],
            ':price' => $totalPrice / $auction['quantity'],
            ':subtotal' => $totalPrice
        ]);
    
        // Update stock
        $stockStmt = $this->pdo->prepare('
            UPDATE product SET stock = stock - :quantity WHERE product_id = :product_id
        ');
        $stockStmt->execute([
            ':quantity' => $auction['quantity'],
            ':product_id' => $auction['product_id']
        ]);
    }

    public function listAuctions(): void {
        try {
            $this->autoEndExpiredAuctions();
            $updateStmt = $this->pdo->prepare("
                UPDATE auctions 
                SET status = 'active', 
                    end_time = NOW() + INTERVAL '15 seconds'
                WHERE status = 'scheduled' 
                AND start_time <= NOW()
            ");
            $updateStmt->execute();
            
            $status = $_GET['status'] ?? 'active';
            $search = trim($_GET['search'] ?? '');
            $page = max(1, (int)($_GET['page'] ?? 1));
            $limit = max(1, min(50, (int)($_GET['limit'] ?? 12)));
            $offset = ($page - 1) * $limit;

            // Validate status
            if (!in_array($status, ['active', 'scheduled', 'ended'])) {
                $status = 'active';
            }

            // Base query
            $baseQuery = '
                FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                JOIN store s ON p.store_id = s.store_id
                WHERE a.status = :status AND p.deleted_at IS NULL
            ';

            $params = [':status' => $status];

            // Search filter
            if (!empty($search)) {
                $baseQuery .= ' AND (p.product_name ILIKE :search OR s.store_name ILIKE :search)';
                $params[':search'] = "%$search%";
            }

            // Count total
            $countStmt = $this->pdo->prepare('SELECT COUNT(DISTINCT a.auction_id) ' . $baseQuery);
            $countStmt->execute($params);
            $total = (int)$countStmt->fetchColumn();
            $totalPages = (int)ceil($total / $limit);

            // Get auctions
            $query = '
                SELECT 
                a.auction_id,
                a.product_id,
                p.product_name,
                p.description,
                p.main_image_path,
                a.quantity,
                a.starting_price,
                a.current_price,
                a.min_increment,
                a.start_time,
                a.end_time,
                a.status,
                a.winner_id,
                s.store_id,
                s.store_name,
                (SELECT COUNT(*) FROM auction_bids ab WHERE ab.auction_id = a.auction_id) as bid_count,
                CASE 
                    WHEN a.status = \'active\' THEN 
                        GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(a.end_time, NOW() + INTERVAL \'15 seconds\') - NOW())))::INTEGER
                    WHEN a.status = \'scheduled\' THEN
                        GREATEST(0, EXTRACT(EPOCH FROM (a.start_time - NOW())))::INTEGER
                    ELSE 0
                END as seconds_remaining,
                (
                    SELECT u.name 
                    FROM auction_bids ab
                    JOIN "user" u ON ab.bidder_id = u.user_id
                    WHERE ab.auction_id = a.auction_id
                    ORDER BY ab.bid_amount DESC, ab.bid_time ASC
                    LIMIT 1
                ) as current_leader_name
            ' . $baseQuery . '
            ORDER BY 
                CASE WHEN a.status = \'ended\' THEN a.end_time END DESC,
                CASE WHEN a.status = \'active\' THEN a.end_time END ASC,
                CASE WHEN a.status = \'scheduled\' THEN a.start_time END ASC
            LIMIT :limit OFFSET :offset
            ';

            $stmt = $this->pdo->prepare($query);
            foreach ($params as $key => $value) {
                $stmt->bindValue($key, $value);
            }
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            $auctions = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Format image paths
            foreach ($auctions as &$auction) {
                if ($auction['main_image_path'] && !str_starts_with($auction['main_image_path'], '/public/')) {
                    $auction['main_image_path'] = '/public/uploads/products/' . $auction['main_image_path'];
                }
                $auction['bid_count'] = (int)$auction['bid_count'];
                $auction['starting_price'] = (int)$auction['starting_price'];
                $auction['current_price'] = (int)$auction['current_price'];
                $auction['min_increment'] = (int)$auction['min_increment'];
                $auction['quantity'] = (int)$auction['quantity'];
                $auction['seconds_remaining'] = (int)$auction['seconds_remaining'];
            }

            echo json_encode([
                'success' => true,
                'data' => $auctions,
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $limit,
                    'total_items' => $total,
                    'total_pages' => $totalPages
                ]
            ]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * GET /api/buyer/auctions/{id}
     * Get auction detail with bid history
     */
    public function getAuctionDetail(int $auctionId): void {
        try {
            $this->autoEndExpiredAuctions();

            $updateStmt = $this->pdo->prepare("
                UPDATE auctions 
                SET status = 'active', 
                    end_time = NOW() + INTERVAL '15 seconds'
                WHERE auction_id = :auction_id
                  AND status = 'scheduled' 
                  AND start_time <= NOW()
                RETURNING auction_id
            ");
            $updateStmt->execute([':auction_id' => $auctionId]);
            
            $justStarted = $updateStmt->fetch(PDO::FETCH_ASSOC);
            if ($justStarted) {
                error_log("Auction $auctionId just started, emitting event");
                $this->emitAuctionStarted($auctionId);
            }

            $checkExpiredStmt = $this->pdo->prepare("
                SELECT auction_id 
                FROM auctions 
                WHERE auction_id = :auction_id 
                  AND status = 'active' 
                  AND end_time <= NOW()
            ");
            $checkExpiredStmt->execute([':auction_id' => $auctionId]);
            $isExpired = $checkExpiredStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($isExpired) {
                error_log("Auction $auctionId expired, ending now");
                $this->endExpiredAuction($auctionId);
            }
            
            // Get auction info
            $stmt = $this->pdo->prepare('
                SELECT 
                    a.auction_id,
                    a.product_id,
                    p.product_name,
                    p.description,
                    p.main_image_path,
                    a.quantity,
                    a.starting_price,
                    a.current_price,
                    a.min_increment,
                    a.start_time,
                    a.end_time,
                    a.status,
                    a.winner_id,
                    (SELECT name FROM "user" WHERE user_id = a.winner_id) as winner_name, 
                    s.store_id,
                    s.store_name,
                    s.store_logo_path,
                    (SELECT COUNT(*) FROM auction_bids ab WHERE ab.auction_id = a.auction_id) as bid_count,
                    CASE 
                        WHEN a.status = \'active\' THEN
                            GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(a.end_time, NOW() + INTERVAL \'15 seconds\') - NOW())))::INTEGER
                        WHEN a.status = \'scheduled\' THEN
                            GREATEST(0, EXTRACT(EPOCH FROM (a.start_time - NOW())))::INTEGER
                        ELSE 0
                    END as seconds_remaining
                FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                JOIN store s ON p.store_id = s.store_id
                WHERE a.auction_id = :auction_id AND p.deleted_at IS NULL
            ');
            $stmt->execute([':auction_id' => $auctionId]);
            $auction = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$auction) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Auction not found']);
                return;
            }
            
            // Format image paths
            if ($auction['main_image_path'] && !str_starts_with($auction['main_image_path'], '/public/')) {
                $auction['main_image_path'] = '/public/uploads/products/' . $auction['main_image_path'];
            }
            if ($auction['store_logo_path'] && !str_starts_with($auction['store_logo_path'], '/public/')) {
                $auction['store_logo_path'] = '/public/uploads/products/' . $auction['store_logo_path'];
            }
            
            // Convert to integers
            $auction['bid_count'] = (int)$auction['bid_count'];
            $auction['starting_price'] = (int)$auction['starting_price'];
            $auction['current_price'] = (int)$auction['current_price'];
            $auction['min_increment'] = (int)$auction['min_increment'];
            $auction['quantity'] = (int)$auction['quantity'];
            $auction['seconds_remaining'] = (int)$auction['seconds_remaining'];
            
            // Get bid history
            $bidStmt = $this->pdo->prepare('
                SELECT 
                    ab.bid_id,
                    ab.bidder_id,
                    ab.bid_amount,
                    ab.bid_time,
                    u.name as bidder_name
                FROM auction_bids ab
                JOIN "user" u ON ab.bidder_id = u.user_id
                WHERE ab.auction_id = :auction_id
                ORDER BY ab.bid_amount DESC, ab.bid_time DESC
            ');
            $bidStmt->execute([':auction_id' => $auctionId]);
            $bids = $bidStmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Add is_you flag if user is logged in
            $currentUserId = $_SESSION['user_id'] ?? null;
            foreach ($bids as &$bid) {
                $bid['is_you'] = ($currentUserId && $bid['bidder_id'] == $currentUserId);
                $bid['bid_amount'] = (int)$bid['bid_amount'];
            }
            
            // Count total unique bidders
            $totalBidders = count(array_unique(array_column($bids, 'bidder_id')));
            
            $auction['total_bidders'] = $totalBidders;
            $auction['bid_history'] = $bids;
            
            // Check if current user is the highest bidder
            $auction['is_winning'] = false;
            if ($currentUserId && count($bids) > 0) {
                $auction['is_winning'] = ($bids[0]['bidder_id'] == $currentUserId);
            }
            
            // Get current user balance
            $auction['user_balance'] = null;
            if ($currentUserId) {
                $balanceStmt = $this->pdo->prepare('SELECT balance FROM "user" WHERE user_id = :user_id');
                $balanceStmt->execute([':user_id' => $currentUserId]);
                $auction['user_balance'] = (int)$balanceStmt->fetchColumn();
            }

            $auction['is_seller'] = false;
            if ($currentUserId) {
                $sellerStmt = $this->pdo->prepare('
                    SELECT COUNT(*) FROM store s
                    JOIN product p ON s.store_id = p.store_id
                    WHERE p.product_id = :product_id AND s.user_id = :user_id
                ');
                $sellerStmt->execute([
                    ':product_id' => $auction['product_id'],
                    ':user_id' => $currentUserId
                ]);
                $auction['is_seller'] = ((int)$sellerStmt->fetchColumn() > 0);
            }

            echo json_encode([
                'success' => true,
                'data' => $auction  // ← Single object, bukan array
            ]);
            
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * POST /api/buyer/auctions/{id}/bid
     * Place a bid on an auction
     */
    public function placeBid(int $auctionId): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Please login to place a bid']);
                return;
            }

            $userId = $_SESSION['user_id'];
            $userRole = $_SESSION['role'] ?? '';

            // Only BUYER can bid
            if ($userRole !== 'BUYER') {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Only buyers can place bids']);
                return;
            }

            // Get bid amount from request
            $input = json_decode(file_get_contents('php://input'), true);
            $bidAmount = (int)($input['bid_amount'] ?? 0);

            if ($bidAmount <= 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid bid amount']);
                return;
            }

            $this->pdo->beginTransaction();

            // Get auction info with lock
            $stmt = $this->pdo->prepare('
                SELECT 
                    a.*,
                    p.store_id,
                    s.user_id as seller_id
                FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                JOIN store s ON p.store_id = s.store_id
                WHERE a.auction_id = :auction_id
                FOR UPDATE
            ');
            $stmt->execute([':auction_id' => $auctionId]);
            $auction = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$auction) {
                $this->pdo->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Auction not found']);
                return;
            }

            // Validate auction status
            if ($auction['status'] !== 'active') {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Auction is not active']);
                return;
            }

            // Validate bidder is not seller
            if ($auction['seller_id'] == $userId) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Seller cannot bid on own auction']);
                return;
            }

            // Calculate minimum bid
            $minBid = max(
                (int)$auction['current_price'] + (int)$auction['min_increment'],
                (int)$auction['starting_price']
            );

            if ($bidAmount < $minBid) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode([
                    'success' => false, 
                    'message' => "Bid must be at least Rp " . number_format($minBid, 0, ',', '.')
                ]);
                return;
            }

            // Get user balance with lock
            $userStmt = $this->pdo->prepare('SELECT balance FROM "user" WHERE user_id = :user_id FOR UPDATE');
            $userStmt->execute([':user_id' => $userId]);
            $userBalance = (int)$userStmt->fetchColumn();

            if ($userBalance < $bidAmount) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode([
                    'success' => false, 
                    'message' => "Insufficient balance. Your balance: Rp " . number_format($userBalance, 0, ',', '.')
                ]);
                return;
            }

            // Check if user already has a bid, refund previous bid
            $prevBidStmt = $this->pdo->prepare('
                SELECT bid_amount FROM auction_bids 
                WHERE auction_id = :auction_id AND bidder_id = :bidder_id
                ORDER BY bid_amount DESC LIMIT 1
            ');
            $prevBidStmt->execute([':auction_id' => $auctionId, ':bidder_id' => $userId]);
            $prevBid = $prevBidStmt->fetch(PDO::FETCH_ASSOC);

            // Refund previous highest bidder (if different user)
            $highestBidStmt = $this->pdo->prepare('
                SELECT bidder_id, bid_amount FROM auction_bids 
                WHERE auction_id = :auction_id
                ORDER BY bid_amount DESC LIMIT 1
            ');
            $highestBidStmt->execute([':auction_id' => $auctionId]);
            $highestBid = $highestBidStmt->fetch(PDO::FETCH_ASSOC);

            if ($highestBid && $highestBid['bidder_id'] != $userId) {
                // Refund previous highest bidder
                $refundStmt = $this->pdo->prepare('
                    UPDATE "user" SET balance = balance + :amount WHERE user_id = :user_id
                ');
                $refundStmt->execute([
                    ':amount' => (int)$highestBid['bid_amount'],
                    ':user_id' => $highestBid['bidder_id']
                ]);

                // Send outbid notification to previous highest bidder
                $this->sendOutbidNotification($highestBid['bidder_id'], $auction, $bidAmount);
            }

            // If user had previous bid, only deduct the difference
            $deductAmount = $bidAmount;
            if ($prevBid) {
                $deductAmount = $bidAmount - (int)$prevBid['bid_amount'];
            }

            // Deduct balance from bidder
            $deductStmt = $this->pdo->prepare('
                UPDATE "user" SET balance = balance - :amount WHERE user_id = :user_id
            ');
            $deductStmt->execute([':amount' => $deductAmount, ':user_id' => $userId]);

            // Insert bid
            $insertBidStmt = $this->pdo->prepare('
                INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time)
                VALUES (:auction_id, :bidder_id, :bid_amount, NOW())
            ');
            $insertBidStmt->execute([
                ':auction_id' => $auctionId,
                ':bidder_id' => $userId,
                ':bid_amount' => $bidAmount
            ]);

            // Update auction current_price and reset end_time 
            $updateAuctionStmt = $this->pdo->prepare('
                UPDATE auctions 
                SET current_price = :current_price, 
                    end_time = NOW() + INTERVAL \'15 seconds\'
                WHERE auction_id = :auction_id
            ');
            $updateAuctionStmt->execute([
                ':current_price' => $bidAmount,
                ':auction_id' => $auctionId
            ]);

            $this->pdo->commit();
            $this->emitBidUpdate($auctionId, $bidAmount, $userId, $newBalance);

            // Get updated user balance
            $newBalanceStmt = $this->pdo->prepare('SELECT balance FROM "user" WHERE user_id = :user_id');
            $newBalanceStmt->execute([':user_id' => $userId]);
            $newBalance = (int)$newBalanceStmt->fetchColumn();

            echo json_encode([
                'success' => true,
                'message' => 'Bid placed successfully',
                'data' => [
                    'bid_amount' => $bidAmount,
                    'new_balance' => $newBalance,
                    'auction_id' => $auctionId
                ]
            ]);

        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    private function emitBidUpdate($auctionId, $bidAmount, $bidderId, $newBalance) {
        try {
            $stmt = $this->pdo->prepare('SELECT name FROM "user" WHERE user_id = :user_id');
            $stmt->execute([':user_id' => $bidderId]);
            $bidderName = $stmt->fetchColumn();

            $countStmt = $this->pdo->prepare('SELECT COUNT(*) FROM auction_bids WHERE auction_id = :auction_id');
            $countStmt->execute([':auction_id' => $auctionId]);
            $bidCount = (int)$countStmt->fetchColumn();

            // Send to Node.js Socket.IO server
            $data = json_encode([
                'auction_id' => $auctionId,
                'bid_amount' => $bidAmount,
                'bidder_name' => $bidderName,
                'bid_count' => $bidCount,
                'seconds_remaining' => 15
            ]);

            $ch = curl_init('http://nodejs:3000/api/auctions/emit-bid');
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'POST');
            curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Content-Length: ' . strlen($data)
            ]);
            curl_setopt($ch, CURLOPT_TIMEOUT, 2);
            curl_exec($ch);
            curl_close($ch);
        } catch (Exception $e) {
            // Log error but don't fail the bid
            error_log('Failed to emit socket event: ' . $e->getMessage());
        }
    }

    private function sendOutbidNotification(int $userId, array $auction, int $newBidAmount): void {
        try {
            $pushHelper = new PushNotificationHelper();

            // Get product name
            $stmt = $this->pdo->prepare('SELECT product_name FROM product WHERE product_id = ?');
            $stmt->execute([$auction['product_id']]);
            $productName = $stmt->fetchColumn() ?: 'Unknown Product';

            $payload = PushNotificationHelper::createOutbidNotification(
                $productName,
                $newBidAmount,
                $auction['auction_id']
            );

            $pushHelper->sendToUser($userId, $payload, 'auction');
        } catch (Exception $e) {
            error_log('Failed to send outbid notification: ' . $e->getMessage());
        }
    }

    private function sendWinNotification(int $userId, array $auction, int $winAmount): void {
        try {
            $pushHelper = new PushNotificationHelper();

            // Get product name
            $stmt = $this->pdo->prepare('SELECT product_name FROM product WHERE product_id = ?');
            $stmt->execute([$auction['product_id']]);
            $productName = $stmt->fetchColumn() ?: 'Unknown Product';

            $payload = PushNotificationHelper::createAuctionWinNotification(
                $productName,
                $winAmount,
                $auction['auction_id']
            );

            $pushHelper->sendToUser($userId, $payload, 'auction');
        } catch (Exception $e) {
            error_log('Failed to send win notification: ' . $e->getMessage());
        }
    }

    private function emitAuctionStarted($auctionId) {
        try {
            $data = json_encode([
                'auction_id' => $auctionId
            ]);
    
            $ch = curl_init('http://nodejs:3000/api/auctions/emit-started');
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'POST');
            curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Content-Length: ' . strlen($data)
            ]);
            curl_setopt($ch, CURLOPT_TIMEOUT, 2);
            curl_exec($ch);
            curl_close($ch);
            
            error_log("Auction started event emitted for auction $auctionId");
        } catch (Exception $e) {
            error_log("Failed to emit auction started: " . $e->getMessage());
        }
    }

    private function emitAuctionEnded($auctionId, $productId, $winnerId) {
        try {
            $data = json_encode([
                'auction_id' => $auctionId,
                'product_id' => $productId,
                'winner_id' => $winnerId
            ]);
    
            $ch = curl_init('http://nodejs:3000/api/auctions/emit-ended');
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'POST');
            curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Content-Length: ' . strlen($data)
            ]);
            curl_setopt($ch, CURLOPT_TIMEOUT, 2);
            curl_exec($ch);
            curl_close($ch);
            
            error_log("Auction ended event emitted for auction $auctionId");
        } catch (Exception $e) {
            error_log("Failed to emit auction ended: " . $e->getMessage());
        }
    }
}

// ===============================
// ROUTING
// ===============================
try {
    $method = $_SERVER['REQUEST_METHOD'];
    $controller = new BuyerAuctionController();

    // Parse path: /api/buyer/auctions/{id}/bid atau /api/buyer/auctions/{id} atau /api/buyer/auctions
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    
    // Remove /api/buyer/auctions prefix
    $cleanPath = preg_replace('#^/api/buyer/auctions#', '', $path);
    $pathParts = array_values(array_filter(explode('/', $cleanPath)));
    
    error_log("=== BUYER AUCTION ROUTING ===");
    error_log("Method: $method");
    error_log("Original Path: $path");
    error_log("Clean Path: $cleanPath");
    error_log("Path Parts: " . json_encode($pathParts));
    
    // Extract auction_id and action
    $auctionId = null;
    $action = null;
    
    foreach ($pathParts as $i => $part) {
        if (is_numeric($part)) {
            $auctionId = (int)$part;
            // Check next element for action (bid)
            if (isset($pathParts[$i + 1]) && $pathParts[$i + 1] === 'bid') {
                $action = 'bid';
            }
            break;
        }
    }
    
    error_log("Parsed Auction ID: " . ($auctionId ?? 'NULL'));
    error_log("Parsed Action: " . ($action ?? 'NULL'));
    
    switch ($method) {
        case 'GET':
            if ($auctionId) {
                error_log("Calling getAuctionDetail($auctionId)");
                $controller->getAuctionDetail($auctionId);
            } else {
                error_log("Calling listAuctions()");
                $controller->listAuctions();
            }
            break;
            
        case 'POST':
            if (!$auctionId) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Auction ID required for POST']);
                break;
            }
            
            if ($action === 'bid') {
                error_log("Calling placeBid($auctionId)");
                $controller->placeBid($auctionId);
            } elseif ($action === 'finalize') {
                error_log("Calling finalizeAuction($auctionId)");
                http_response_code(501);
                echo json_encode(['success' => false, 'message' => 'Finalize not implemented yet']);
            } else {
                error_log("Invalid action: " . ($action ?? 'NULL'));
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid action. Use /bid or /finalize']);
            }
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    error_log("ROUTING ERROR: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>