<?php
require_once __DIR__ . '/../../middleware/authMiddleware.php';
require_once __DIR__ . '/../../model/Database.php';

header('Content-Type: application/json');

class AuctionController {
    private $db;
    private $pdo;

    public function __construct() {
        $this->db = new Database();
        $this->pdo = $this->db->connect();
    }

    private function getStoreId() {
        $userId = $_SESSION['user_id'];
        $stmt = $this->pdo->prepare('SELECT store_id FROM "store" WHERE user_id = ?');
        $stmt->execute([$userId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ? $result['store_id'] : null;
    }

    public function createAuction() {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }

            $input = json_decode(file_get_contents('php://input'), true);
            
            $productId = (int)($input['product_id'] ?? 0);
            $quantity = (int)($input['quantity'] ?? 0);
            $startingPrice = (int)($input['starting_price'] ?? 0);
            $minIncrement = (int)($input['min_increment'] ?? 0);
            $startTime = $input['start_time'] ?? '';

            // Validation
            if (!$productId || !$quantity || !$startingPrice || !$minIncrement || !$startTime) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'All fields are required']);
                return;
            }

            // Check kalau product ada dan milik seller
            $stmt = $this->pdo->prepare('
                SELECT p.* FROM product p
                WHERE p.product_id = ? AND p.store_id = ? AND p.deleted_at IS NULL
            ');
            $stmt->execute([$productId, $storeId]);
            $product = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$product) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Product not found']);
                return;
            }

            // Check stock
            if ($quantity > $product['stock']) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Quantity exceeds available stock']);
                return;
            }

            // Check seller punya active auction
            $stmt = $this->pdo->prepare('
                SELECT COUNT(*) FROM auction a
                JOIN product p ON a.product_id = p.product_id
                WHERE p.store_id = ? AND a.status IN (?, ?)
            ');
            $stmt->execute([$storeId, 'AKTIF', 'SCHEDULED']);
            $activeCount = $stmt->fetchColumn();

            if ($activeCount > 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'You already have an active auction. Only 1 auction allowed at a time.']);
                return;
            }

            // Validasi start time
            $startDateTime = new DateTime($startTime);
            $now = new DateTime();
            $now->add(new DateInterval('PT1H'));

            if ($startDateTime < $now) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Start time must be at least 1 hour from now']);
                return;
            }

            // Create auction
            $this->pdo->beginTransaction();

            $stmt = $this->pdo->prepare('
                INSERT INTO auction (product_id, quantity, starting_price, current_price, min_increment, start_time, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
                RETURNING auction_id
            ');
            
            $stmt->execute([
                $productId,
                $quantity,
                $startingPrice,
                $startingPrice, 
                $minIncrement,
                $startTime,
                'SCHEDULED' /
            ]);

            $auctionId = $stmt->fetchColumn();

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
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}

// Route handling
try {
    $method = $_SERVER['REQUEST_METHOD'];
    $controller = new AuctionController();

    switch ($method) {
        case 'POST':
            $controller->createAuction();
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