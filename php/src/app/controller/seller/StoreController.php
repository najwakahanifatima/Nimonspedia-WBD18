<?php
require_once __DIR__ . '/../../middleware/authMiddleware.php';
require_once __DIR__ . '/../../model/Database.php';

header('Content-Type: application/json');

class StoreController {
    private $db;
    private $pdo;

    public function __construct() {
        try {
            $this->db = new Database();
            $this->pdo = $this->db->connect();
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Database connection failed: ' . $e->getMessage()]);
            exit;
        }
    }

    public function getStore() {
        try {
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
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
        }
    }

    public function updateStore() {
        try {
            AuthMiddleware::checkSeller();
            
            $userId = $_SESSION['user_id'];
            $storeName = trim($_POST['store_name'] ?? '');
            $storeDescription = trim($_POST['store_description'] ?? '');
            
            if (empty($storeName)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Store name is required']);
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
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
        }
    }

    public function getDashboardStats() {
        try {
            AuthMiddleware::checkSeller();
            
            $userId = $_SESSION['user_id'];
            
            // Get store info
            $storeStmt = $this->pdo->prepare('SELECT store_id, balance FROM "store" WHERE user_id = ?');
            $storeStmt->execute([$userId]);
            $store = $storeStmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$store) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }
            
            $storeId = $store['store_id'];
            
            // Get total products
            $productStmt = $this->pdo->prepare('SELECT COUNT(*) FROM "product" WHERE store_id = ? AND deleted_at IS NULL');
            $productStmt->execute([$storeId]);
            $totalProducts = $productStmt->fetchColumn();
            
            // Get pending orders
            $pendingStmt = $this->pdo->prepare('SELECT COUNT(*) FROM "order" WHERE store_id = ? AND status = ?');
            $pendingStmt->execute([$storeId, 'waiting_approval']);
            $pendingOrders = $pendingStmt->fetchColumn();
            
            // Get low stock products
            $lowStockStmt = $this->pdo->prepare('SELECT COUNT(*) FROM "product" WHERE store_id = ? AND stock < ? AND deleted_at IS NULL');
            $lowStockStmt->execute([$storeId, 5]);
            $lowStockProducts = $lowStockStmt->fetchColumn();
            
            // Get total revenue from completed orders
            $revenueStmt = $this->pdo->prepare('SELECT COALESCE(SUM(total_price), 0) FROM "order" WHERE store_id = ? AND status = ?');
            $revenueStmt->execute([$storeId, 'received']);
            $totalRevenue = $revenueStmt->fetchColumn();
            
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
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
        }
    }

    private function handleStoreImageUpload($file) {
        $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        $maxSize = 2 * 1024 * 1024; 
    
        if (!in_array($file['type'], $allowedTypes)) {
            return false;
        }
    
        if ($file['size'] > $maxSize) {
            return false;
        }
    
        $uploadDir = __DIR__ . '/../../../public/uploads/store_logo/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        
        if (!in_array(strtolower($extension), $allowedExtensions)) {
            return false;
        }
    
        $filename = uniqid('store_') . '.' . strtolower($extension);
        $filepath = $uploadDir . $filename;
    
        if (move_uploaded_file($file['tmp_name'], $filepath)) {
            return '/public/uploads/store_logo/' . $filename;
        }
    
        return false;
    }
}

// Route handling
try {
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
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>