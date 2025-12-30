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

    public function createOrderFromAuction(): void {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            $auctionId = (int)($input['auction_id'] ?? 0);
            $winnerId = (int)($input['winner_id'] ?? 0);
            $productId = (int)($input['product_id'] ?? 0);
            $storeId = (int)($input['store_id'] ?? 0);
            $quantity = (int)($input['quantity'] ?? 0);
            $finalPrice = (int)($input['final_price'] ?? 0);

            if (!$auctionId || !$winnerId || !$productId || !$storeId || !$quantity || !$finalPrice) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Missing required fields']);
                return;
            }

            $this->pdo->beginTransaction();

            // Get winner's address
            $buyerStmt = $this->pdo->prepare('SELECT address FROM "user" WHERE user_id = :user_id');
            $buyerStmt->execute([':user_id' => $winnerId]);
            $buyer = $buyerStmt->fetch(PDO::FETCH_ASSOC);

            if (!$buyer) {
                $this->pdo->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Winner not found']);
                return;
            }

            // Create order
            $orderStmt = $this->pdo->prepare('
                INSERT INTO "order" (buyer_id, store_id, total_price, shipping_address, status, created_at, confirmed_at)
                VALUES (:buyer_id, :store_id, :total_price, :address, \'approved\', NOW(), NOW())
                RETURNING order_id
            ');
            $orderStmt->execute([
                ':buyer_id' => $winnerId,
                ':store_id' => $storeId,
                ':total_price' => $finalPrice,
                ':address' => $buyer['address']
            ]);
            $orderId = $orderStmt->fetchColumn();

            // Create order items
            $itemStmt = $this->pdo->prepare('
                INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
                VALUES (:order_id, :product_id, :quantity, :price, :subtotal)
            ');
            $itemStmt->execute([
                ':order_id' => $orderId,
                ':product_id' => $productId,
                ':quantity' => $quantity,
                ':price' => (int)($finalPrice / $quantity),
                ':subtotal' => $finalPrice
            ]);

            // Deduct stock
            $stockStmt = $this->pdo->prepare('
                UPDATE product SET stock = stock - :quantity WHERE product_id = :product_id
            ');
            $stockStmt->execute([
                ':quantity' => $quantity,
                ':product_id' => $productId
            ]);

            $this->pdo->commit();

            // Send win notification
            $this->sendWinNotification($winnerId, 
                ['product_id' => $productId, 'auction_id' => $auctionId], 
                $finalPrice
            );

            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Order created successfully',
                'order_id' => $orderId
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

    public function listAuctions(): void {
        try {
            $status = $_GET['status'] ?? 'active';
            $search = trim($_GET['search'] ?? '');
            $page = max(1, (int)($_GET['page'] ?? 1));
            $limit = max(1, min(50, (int)($_GET['limit'] ?? 12)));
            $offset = ($page - 1) * $limit;

            if (!in_array($status, ['active', 'scheduled', 'ended'])) {
                $status = 'active';
            }

            $baseQuery = '
                FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                JOIN store s ON p.store_id = s.store_id
                WHERE a.status = :status AND p.deleted_at IS NULL
            ';

            $params = [':status' => $status];

            if (!empty($search)) {
                $baseQuery .= ' AND (p.product_name ILIKE :search OR s.store_name ILIKE :search)';
                $params[':search'] = "%$search%";
            }

            $countStmt = $this->pdo->prepare('SELECT COUNT(DISTINCT a.auction_id) ' . $baseQuery);
            $countStmt->execute($params);
            $total = (int)$countStmt->fetchColumn();
            $totalPages = (int)ceil($total / $limit);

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

    public function getAuctionDetail(int $auctionId): void {
        try {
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
            
            if ($auction['main_image_path'] && !str_starts_with($auction['main_image_path'], '/public/')) {
                $auction['main_image_path'] = '/public/uploads/products/' . $auction['main_image_path'];
            }
            if ($auction['store_logo_path'] && !str_starts_with($auction['store_logo_path'], '/public/')) {
                $auction['store_logo_path'] = '/public/uploads/products/' . $auction['store_logo_path'];
            }
            
            $auction['bid_count'] = (int)$auction['bid_count'];
            $auction['starting_price'] = (int)$auction['starting_price'];
            $auction['current_price'] = (int)$auction['current_price'];
            $auction['min_increment'] = (int)$auction['min_increment'];
            $auction['quantity'] = (int)$auction['quantity'];
            $auction['seconds_remaining'] = (int)$auction['seconds_remaining'];
            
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
            
            $currentUserId = $_SESSION['user_id'] ?? null;
            foreach ($bids as &$bid) {
                $bid['is_you'] = ($currentUserId && $bid['bidder_id'] == $currentUserId);
                $bid['bid_amount'] = (int)$bid['bid_amount'];
            }
            
            $totalBidders = count(array_unique(array_column($bids, 'bidder_id')));
            
            $auction['total_bidders'] = $totalBidders;
            $auction['bid_history'] = $bids;
            
            $auction['is_winning'] = false;
            if ($currentUserId && count($bids) > 0) {
                $auction['is_winning'] = ($bids[0]['bidder_id'] == $currentUserId);
            }
            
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
                'data' => $auction
            ]);
            
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    public function placeBid(int $auctionId): void {
        try {
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Please login to place a bid']);
                return;
            }

            $userId = $_SESSION['user_id'];
            $userRole = $_SESSION['role'] ?? '';

            if ($userRole !== 'BUYER') {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'Only buyers can place bids']);
                return;
            }

            $input = json_decode(file_get_contents('php://input'), true);
            $bidAmount = (int)($input['bid_amount'] ?? 0);

            if ($bidAmount <= 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid bid amount']);
                return;
            }

            $this->pdo->beginTransaction();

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

            if ($auction['status'] !== 'active') {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Auction is not active']);
                return;
            }

            if ($auction['seller_id'] == $userId) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Seller cannot bid on own auction']);
                return;
            }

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

            $prevBidStmt = $this->pdo->prepare('
                SELECT bid_amount FROM auction_bids 
                WHERE auction_id = :auction_id AND bidder_id = :bidder_id
                ORDER BY bid_amount DESC LIMIT 1
            ');
            $prevBidStmt->execute([':auction_id' => $auctionId, ':bidder_id' => $userId]);
            $prevBid = $prevBidStmt->fetch(PDO::FETCH_ASSOC);

            $highestBidStmt = $this->pdo->prepare('
                SELECT bidder_id, bid_amount FROM auction_bids 
                WHERE auction_id = :auction_id
                ORDER BY bid_amount DESC LIMIT 1
            ');
            $highestBidStmt->execute([':auction_id' => $auctionId]);
            $highestBid = $highestBidStmt->fetch(PDO::FETCH_ASSOC);

            if ($highestBid && $highestBid['bidder_id'] != $userId) {
                $refundStmt = $this->pdo->prepare('
                    UPDATE "user" SET balance = balance + :amount WHERE user_id = :user_id
                ');
                $refundStmt->execute([
                    ':amount' => (int)$highestBid['bid_amount'],
                    ':user_id' => $highestBid['bidder_id']
                ]);

                $this->sendOutbidNotification($highestBid['bidder_id'], $auction, $bidAmount);
            }

            $deductAmount = $bidAmount;
            if ($prevBid) {
                $deductAmount = $bidAmount - (int)$prevBid['bid_amount'];
            }

            $deductStmt = $this->pdo->prepare('
                UPDATE "user" SET balance = balance - :amount WHERE user_id = :user_id
            ');
            $deductStmt->execute([':amount' => $deductAmount, ':user_id' => $userId]);

            $insertBidStmt = $this->pdo->prepare('
                INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time)
                VALUES (:auction_id, :bidder_id, :bid_amount, NOW())
            ');
            $insertBidStmt->execute([
                ':auction_id' => $auctionId,
                ':bidder_id' => $userId,
                ':bid_amount' => $bidAmount
            ]);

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

            $newBalanceStmt = $this->pdo->prepare('SELECT balance FROM "user" WHERE user_id = :user_id');
            $newBalanceStmt->execute([':user_id' => $userId]);
            $newBalance = (int)$newBalanceStmt->fetchColumn();

            $this->emitBidUpdate($auctionId, $bidAmount, $userId);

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

    private function emitBidUpdate($auctionId, $bidAmount, $bidderId) {
        try {
            $stmt = $this->pdo->prepare('SELECT name FROM "user" WHERE user_id = :user_id');
            $stmt->execute([':user_id' => $bidderId]);
            $bidderName = $stmt->fetchColumn();

            $countStmt = $this->pdo->prepare('SELECT COUNT(*) FROM auction_bids WHERE auction_id = :auction_id');
            $countStmt->execute([':auction_id' => $auctionId]);
            $bidCount = (int)$countStmt->fetchColumn();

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
            error_log('Failed to emit socket event: ' . $e->getMessage());
        }
    }

    private function sendOutbidNotification(int $userId, array $auction, int $newBidAmount): void {
        try {
            $pushHelper = new PushNotificationHelper();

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
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $controller = new BuyerAuctionController();

    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $cleanPath = preg_replace('#^/api/buyer/auctions#', '', $path);
    $pathParts = array_values(array_filter(explode('/', $cleanPath)));
    
    $auctionId = null;
    $action = null;
    $isCreateOrder = false;
    
    foreach ($pathParts as $i => $part) {
        if ($part === 'create-order') {
            $isCreateOrder = true;
            break;
        }
        if (is_numeric($part)) {
            $auctionId = (int)$part;
            if (isset($pathParts[$i + 1]) && $pathParts[$i + 1] === 'bid') {
                $action = 'bid';
            }
            break;
        }
    }
    
    switch ($method) {
        case 'GET':
            if ($auctionId) {
                $controller->getAuctionDetail($auctionId);
            } else {
                $controller->listAuctions();
            }
            break;
            
        case 'POST':
            if ($isCreateOrder) {
                $controller->createOrderFromAuction();
                break;
            }

            if (!$auctionId) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Auction ID required for POST']);
                break;
            }
            
            if ($action === 'bid') {
                $controller->placeBid($auctionId);
            } else {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid action. Use /bid']);
            }
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>