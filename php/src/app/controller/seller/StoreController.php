<?php
session_start();
require_once __DIR__ . '/../middleware/authMiddleware.php';
require_once __DIR__ . '/../model/database.php';

header('Content-Type: application/json');

class StoreController {
    private $db;
    private $pdo;

    public function __construct() {
        $this->db = new Database();
        $this->pdo = $this->db->connect();
    }

    public function getStore() {
        AuthMiddleware::checkSeller();
        
        $userId = $_SESSION['user_id'];
        
        $stmt = $this->pdo->prepare('
            SELECT s.*, u.name as owner_name, u.email as owner_email, u.address as owner_address
            FROM "store" s 
            JOIN "user" u ON s.user_id = u.user_id 
            WHERE s.user_id = ?
        ');
        $stmt->execute([$userId]);
        
        $store = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$store) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        echo json_encode([
            'success' => true,
            'data' => $store
        ]);
    }

    public function updateStore() {
        AuthMiddleware::checkSeller();
        
        $userId = $_SESSION['user_id'];
        $storeName = trim($_POST['store_name'] ?? '');
        $storeDescription = trim($_POST['store_description'] ?? '');

        if (empty($storeName)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Store name is required']);
            return;
        }

        if (strlen($storeName) > 100) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Store name must not exceed 100 characters']);
            return;
        }

        $stmt = $this->pdo->prepare('SELECT store_id FROM "store" WHERE store_name = ? AND user_id != ?');
        $stmt->execute([$storeName, $userId]);
        if ($stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Store name already exists']);
            return;
        }

        $stmt = $this->pdo->prepare('
            UPDATE "store" 
            SET store_name = ?, store_description = ?, updated_at = NOW() 
            WHERE user_id = ?
            RETURNING store_id, store_name, store_description
        ');
        
        $stmt->execute([$storeName, $storeDescription, $userId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($result) {
            echo json_encode([
                'success' => true,
                'message' => 'Store updated successfully',
                'data' => $result
            ]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to update store']);
        }
    }

    public function getDashboardStats() {
        AuthMiddleware::checkSeller();
        
        $userId = $_SESSION['user_id'];
        
        $storeStmt = $this->pdo->prepare('SELECT store_id, balance FROM "store" WHERE user_id = ?');
        $storeStmt->execute([$userId]);
        $store = $storeStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$store) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $storeId = $store['store_id'];

        $stmt = $this->pdo->prepare('SELECT COUNT(*) as total FROM "product" WHERE store_id = ? AND deleted_at IS NULL');
        $stmt->execute([$storeId]);
        $totalProducts = $stmt->fetchColumn();

        $stmt = $this->pdo->prepare('SELECT COUNT(*) as total FROM "order" WHERE store_id = ? AND status = ?');
        $stmt->execute([$storeId, 'waiting_approval']);
        $pendingOrders = $stmt->fetchColumn();

        $stmt = $this->pdo->prepare('SELECT COUNT(*) as total FROM "product" WHERE store_id = ? AND quantity < 10 AND deleted_at IS NULL');
        $stmt->execute([$storeId]);
        $lowStockProducts = $stmt->fetchColumn();

        $stmt = $this->pdo->prepare('SELECT COALESCE(SUM(total_price), 0) as total FROM "order" WHERE store_id = ? AND status = ?');
        $stmt->execute([$storeId, 'received']);
        $totalRevenue = $stmt->fetchColumn();

        echo json_encode([
            'success' => true,
            'data' => [
                'total_products' => (int)$totalProducts,
                'pending_orders' => (int)$pendingOrders,
                'low_stock_products' => (int)$lowStockProducts,
                'total_revenue' => (int)$totalRevenue,
                'current_balance' => (int)$store['balance']
            ]
        ]);
    }
}

// Route handling
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

$controller = new StoreController();

switch ($method) {
    case 'GET':
        if ($action === 'dashboard') {
            $controller->getDashboardStats();
        } else {
            $controller->getStore();
        }
        break;
    case 'PUT':
        parse_str(file_get_contents("php://input"), $_POST);
        $controller->updateStore();
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
}
?>