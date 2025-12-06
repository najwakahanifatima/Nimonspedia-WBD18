<?php
session_start();
require_once __DIR__ . '/../../model/Database.php';

header('Content-Type: application/json');

class SellerAuctionController {
    private $pdo;

    public function __construct() {
        $db = new Database();
        $this->pdo = $db->connect();
    }

    private function checkSellerAuth(): ?array {
        if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'SELLER') {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return null;
        }
        return [
            'user_id' => $_SESSION['user_id'],
            'role' => $_SESSION['role']
        ];
    }

    private function getStoreId(int $userId): ?int {
        $stmt = $this->pdo->prepare('SELECT store_id FROM store WHERE user_id = :user_id');
        $stmt->execute([':user_id' => $userId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ? (int)$result['store_id'] : null;
    }

    /**
     * POST /api/seller/auctions
     * Create new auction
     */
    public function createAuction(): void {
        try {
            $auth = $this->checkSellerAuth();
            if (!$auth) return;

            $storeId = $this->getStoreId($auth['user_id']);
            if (!$storeId) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }

            // Get input
            $input = json_decode(file_get_contents('php://input'), true);

            $productId = (int)($input['product_id'] ?? 0);
            $quantity = (int)($input['quantity'] ?? 0);
            $startingPrice = (int)($input['starting_price'] ?? 0);
            $minIncrement = (int)($input['min_increment'] ?? 1000);
            $startTime = $input['start_time'] ?? '';

            // Validation
            if (!$productId || !$quantity || !$startingPrice || !$startTime) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'All fields are required']);
                return;
            }

            if ($minIncrement < 1000) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Minimum increment must be at least Rp 1.000']);
                return;
            }

            if ($startingPrice < 1000) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Starting price must be at least Rp 1.000']);
                return;
            }

            $this->pdo->beginTransaction();

            // Check product exists and belongs to seller
            $productStmt = $this->pdo->prepare('
                SELECT * FROM product 
                WHERE product_id = :product_id AND store_id = :store_id AND deleted_at IS NULL
            ');
            $productStmt->execute([':product_id' => $productId, ':store_id' => $storeId]);
            $product = $productStmt->fetch(PDO::FETCH_ASSOC);

            if (!$product) {
                $this->pdo->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Product not found']);
                return;
            }

            // Check stock
            if ($quantity > (int)$product['stock']) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Quantity exceeds available stock']);
                return;
            }

            // Check seller doesn't have active auction
            $activeAuctionStmt = $this->pdo->prepare('
                SELECT COUNT(*) FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                WHERE p.store_id = :store_id AND a.status IN (\'scheduled\', \'active\')
            ');
            $activeAuctionStmt->execute([':store_id' => $storeId]);
            $activeCount = (int)$activeAuctionStmt->fetchColumn();

            if ($activeCount > 0) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'You already have an active auction. Only 1 auction allowed at a time.']);
                return;
            }

            // Validate start time (must be at least 1 hour from now)
            $startDateTime = new DateTime($startTime);
            $startDateTime->setTimezone(new DateTimeZone('UTC'));
            $minStartTime = new DateTime();
            $minStartTime->add(new DateInterval('PT1H'));

            if ($startDateTime < $minStartTime) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Start time must be at least 1 hour from now']);
                return;
            }

            // Create auction
            $insertStmt = $this->pdo->prepare('
                INSERT INTO auctions (product_id, quantity, starting_price, current_price, min_increment, start_time, status, created_at)
                VALUES (:product_id, :quantity, :starting_price, :starting_price, :min_increment, :start_time, \'scheduled\', NOW())
                RETURNING auction_id
            ');
            $insertStmt->execute([
                ':product_id' => $productId,
                ':quantity' => $quantity,
                ':starting_price' => $startingPrice,
                ':min_increment' => $minIncrement,
                ':start_time' => $startDateTime->format('Y-m-d H:i:s')
            ]);

            $auctionId = $insertStmt->fetchColumn();

            $this->pdo->commit();

            echo json_encode([
                'success' => true,
                'message' => 'Auction created successfully',
                'data' => ['auction_id' => $auctionId]
            ]);

        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
        }
    }

    /**
     * POST /api/seller/auctions/{id}/cancel
     * Cancel auction (only if no bids)
     */
    public function cancelAuction(int $auctionId): void {
        try {
            error_log("=== CANCEL AUCTION ===");
            error_log("Auction ID: $auctionId");
            
            $auth = $this->checkSellerAuth();
            if (!$auth) return;

            $storeId = $this->getStoreId($auth['user_id']);
            
            error_log("Store ID: $storeId");

            $this->pdo->beginTransaction();

            // Get auction
            $stmt = $this->pdo->prepare('
                SELECT a.*, p.store_id
                FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                WHERE a.auction_id = :auction_id
                FOR UPDATE
            ');
            $stmt->execute([':auction_id' => $auctionId]);
            $auction = $stmt->fetch(PDO::FETCH_ASSOC);

            error_log("Auction found: " . ($auction ? 'YES' : 'NO'));
            
            if (!$auction || $auction['store_id'] != $storeId) {
                $this->pdo->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Auction not found']);
                return;
            }

            // Check if auction has bids
            $bidCountStmt = $this->pdo->prepare('SELECT COUNT(*) FROM auction_bids WHERE auction_id = :auction_id');
            $bidCountStmt->execute([':auction_id' => $auctionId]);
            $bidCount = (int)$bidCountStmt->fetchColumn();

            error_log("Bid count: $bidCount");

            if ($bidCount > 0) {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Cannot cancel auction with existing bids. Use "Stop Auction" instead.']);
                return;
            }

            // Cancel auction
            $updateStmt = $this->pdo->prepare('UPDATE auctions SET status = \'cancelled\' WHERE auction_id = :auction_id');
            $updateStmt->execute([':auction_id' => $auctionId]);

            $this->pdo->commit();
            
            echo json_encode(['success' => true, 'message' => 'Auction cancelled successfully']);
            
        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            error_log("Cancel auction error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
        }
    }

    /**
     * POST /api/seller/auctions/{id}/stop
     * Stop auction (with bids - ends immediately with winner)
     */
    public function stopAuction(int $auctionId): void {
        try {
            $auth = $this->checkSellerAuth();
            if (!$auth) return;

            $storeId = $this->getStoreId($auth['user_id']);

            $this->pdo->beginTransaction();

            // Get auction
            $stmt = $this->pdo->prepare('
                SELECT a.*, p.store_id
                FROM auctions a
                JOIN product p ON a.product_id = p.product_id
                WHERE a.auction_id = :auction_id
                FOR UPDATE
            ');
            $stmt->execute([':auction_id' => $auctionId]);
            $auction = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$auction || $auction['store_id'] != $storeId) {
                $this->pdo->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Auction not found']);
                return;
            }

            if ($auction['status'] !== 'active') {
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Only active auctions can be stopped']);
                return;
            }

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
                $this->pdo->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'No bids found. Use "Cancel Auction" instead.']);
                return;
            }

            // End auction with winner
            $updateStmt = $this->pdo->prepare('
                UPDATE auctions 
                SET status = \'ended\', 
                    winner_id = :winner_id,
                    end_time = NOW()
                WHERE auction_id = :auction_id
            ');
            $updateStmt->execute([
                ':winner_id' => $winner['bidder_id'],
                ':auction_id' => $auctionId
            ]);

            // Create order for winner
            $this->createOrderForWinner($auctionId, $winner['bidder_id'], (int)$winner['bid_amount'], $auction);

            $this->pdo->commit();

            echo json_encode(['success' => true, 'message' => 'Auction stopped successfully. Order created for winner.']);

        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
        }
    }

    private function createOrderForWinner(int $auctionId, int $buyerId, int $totalPrice, array $auction): void {
        // Get buyer address
        $buyerStmt = $this->pdo->prepare('SELECT address FROM "user" WHERE user_id = :user_id');
        $buyerStmt->execute([':user_id' => $buyerId]);
        $buyer = $buyerStmt->fetch(PDO::FETCH_ASSOC);

        // Get store_id from product
        $productStmt = $this->pdo->prepare('SELECT store_id FROM product WHERE product_id = :product_id');
        $productStmt->execute([':product_id' => $auction['product_id']]);
        $product = $productStmt->fetch(PDO::FETCH_ASSOC);

        // Create order with status 'approved'
        $orderStmt = $this->pdo->prepare('
            INSERT INTO "order" (buyer_id, store_id, total_price, shipping_address, status, created_at, confirmed_at)
            VALUES (:buyer_id, :store_id, :total_price, :shipping_address, \'approved\', NOW(), NOW())
            RETURNING order_id
        ');
        $orderStmt->execute([
            ':buyer_id' => $buyerId,
            ':store_id' => $product['store_id'],
            ':total_price' => $totalPrice,
            ':shipping_address' => $buyer['address']
        ]);
        $orderId = $orderStmt->fetchColumn();

        // Create order item
        $orderItemStmt = $this->pdo->prepare('
            INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
            VALUES (:order_id, :product_id, :quantity, :price, :subtotal)
        ');
        $orderItemStmt->execute([
            ':order_id' => $orderId,
            ':product_id' => $auction['product_id'],
            ':quantity' => $auction['quantity'],
            ':price' => $totalPrice / $auction['quantity'],
            ':subtotal' => $totalPrice
        ]);

        // Update product stock
        $stockStmt = $this->pdo->prepare('
            UPDATE product SET stock = stock - :quantity WHERE product_id = :product_id
        ');
        $stockStmt->execute([
            ':quantity' => $auction['quantity'],
            ':product_id' => $auction['product_id']
        ]);

        // Transfer money to seller
        $sellerStmt = $this->pdo->prepare('
            UPDATE store SET balance = balance + :amount WHERE store_id = :store_id
        ');
        $sellerStmt->execute([
            ':amount' => $totalPrice,
            ':store_id' => $product['store_id']
        ]);
}
}

// ===============================
// ROUTING
// ===============================
try {
    $method = $_SERVER['REQUEST_METHOD'];
    $controller = new SellerAuctionController();
    
    // Parse path from REQUEST_URI instead of PATH_INFO
    $uri = $_SERVER['REQUEST_URI'];
    $path = parse_url($uri, PHP_URL_PATH);
    
    // Remove /api/seller/auctions prefix
    $path = preg_replace('#^/api/seller/auctions#', '', $path);
    $pathParts = array_values(array_filter(explode('/', $path)));
    
    // Debug logging
    error_log("=== SELLER AUCTION ROUTING ===");
    error_log("Method: $method");
    error_log("Original URI: $uri");
    error_log("Parsed path: $path");
    error_log("Path parts: " . json_encode($pathParts));
    
    // Parse auction_id and action
    $auctionId = null;
    $action = null;
    
    // Check if first part is numeric (auction ID)
    if (count($pathParts) >= 1 && is_numeric($pathParts[0])) {
        $auctionId = (int)$pathParts[0];
        
        // Check if second part is action (cancel/stop)
        if (count($pathParts) >= 2) {
            $action = $pathParts[1];
        }
    }
    
    error_log("Auction ID: " . ($auctionId ?? 'NULL'));
    error_log("Action: " . ($action ?? 'NULL'));
    
    // Route to appropriate method
    switch ($method) {
        case 'POST':
            if (!$auctionId) {
                // POST /api/seller/auctions - Create auction
                $controller->createAuction();
            } elseif ($action === 'cancel') {
                // POST /api/seller/auctions/{id}/cancel
                $controller->cancelAuction($auctionId);
            } elseif ($action === 'stop') {
                // POST /api/seller/auctions/{id}/stop
                $controller->stopAuction($auctionId);
            } else {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid action. Use /cancel or /stop']);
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