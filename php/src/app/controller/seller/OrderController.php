<?php

error_reporting(E_ALL & ~E_NOTICE & ~E_WARNING);
ini_set('display_errors', '0');

ob_start();

require_once __DIR__ . '/../../middleware/authMiddleware.php';
require_once __DIR__ . '/../../model/Database.php';
require_once __DIR__ . '/../../helper/PushNotificationHelper.php';

header('Content-Type: application/json');

ob_end_clean();

class OrderController {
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

    public function getOrders() {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = in_array((int)($_GET['limit'] ?? 8), [4, 8, 12, 20]) ? (int)$_GET['limit'] : 8;
        $status = trim($_GET['status'] ?? '');
        $search = trim($_GET['search'] ?? '');

        $offset = ($page - 1) * $limit;

        $whereConditions = ['o.store_id = ?'];
        $params = [$storeId];

        if (!empty($status)) {
            $allowedStatuses = ['waiting_approval', 'approved', 'rejected', 'on_delivery', 'received'];
            if (in_array($status, $allowedStatuses)) {
                $whereConditions[] = 'o.status = ?';
                $params[] = $status;
            }
        }

        if (!empty($search)) {
            $whereConditions[] = '(CAST(o.order_id AS TEXT) ILIKE ? OR u.name ILIKE ?)';
            $params[] = '%' . $search . '%';
            $params[] = '%' . $search . '%';
        }

        $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);

        $countSql = "
            SELECT COUNT(*) 
            FROM \"order\" o 
            JOIN \"user\" u ON o.buyer_id = u.user_id 
            $whereClause
        ";
        $countStmt = $this->pdo->prepare($countSql);
        $countStmt->execute($params);
        $totalItems = $countStmt->fetchColumn();

        $sql = "
            SELECT o.*, u.name as buyer_name, u.email as buyer_email
            FROM \"order\" o 
            JOIN \"user\" u ON o.buyer_id = u.user_id 
            $whereClause
            ORDER BY o.created_at DESC
            LIMIT ? OFFSET ?
        ";

        $params[] = $limit;
        $params[] = $offset;

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($orders as &$order) {
            $itemsStmt = $this->pdo->prepare('
                SELECT oi.*, p.product_name as product_name 
                FROM order_items oi 
                JOIN product p ON oi.product_id = p.product_id
                WHERE oi.order_id = ?
            ');
            $itemsStmt->execute([$order['order_id']]);
            $order['items'] = $itemsStmt->fetchAll(PDO::FETCH_ASSOC);
        }

        echo json_encode([
            'success' => true,
            'data' => $orders,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_items' => (int)$totalItems,
                'total_pages' => ceil($totalItems / $limit)
            ]
        ]);
    }

    public function getOrder($orderId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $stmt = $this->pdo->prepare('
            SELECT o.*, u.name as buyer_name, u.email as buyer_email, u.address as buyer_address
            FROM "order" o 
            JOIN "user" u ON o.buyer_id = u.user_id
            WHERE o.order_id = ? AND o.store_id = ?
        ');
        $stmt->execute([$orderId, $storeId]);
        
        $order = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$order) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Order not found']);
            return;
        }

        $itemsStmt = $this->pdo->prepare('
            SELECT oi.*, p.product_name as product_name, p.description as product_description
            FROM order_items oi 
            JOIN product p ON oi.product_id = p.product_id
            WHERE oi.order_id = ?
        ');
        $itemsStmt->execute([$orderId]);
        $order['items'] = $itemsStmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'data' => $order
        ]);
    }

    public function approveOrder($orderId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        try {
            $this->pdo->beginTransaction();

            $stmt = $this->pdo->prepare('
                SELECT order_id, status 
                FROM "order" 
                WHERE order_id = ? AND store_id = ? AND status = ?
            ');
            $stmt->execute([$orderId, $storeId, 'waiting_approval']);
            
            if (!$stmt->fetch()) {
                throw new Exception('Order not found or not in waiting approval status');
            }

            $stmt = $this->pdo->prepare('
                UPDATE "order" 
                SET status = ?, confirmed_at = NOW() 
                WHERE order_id = ?
            ');
            $stmt->execute(['approved', $orderId]);

            // Get buyer_id for notification
            $buyerStmt = $this->pdo->prepare('SELECT buyer_id FROM "order" WHERE order_id = ?');
            $buyerStmt->execute([$orderId]);
            $buyerRow = $buyerStmt->fetch(PDO::FETCH_ASSOC);

            $this->pdo->commit();

            // Send push notification to buyer
            if ($buyerRow) {
                $pushHelper = new PushNotificationHelper();
                $payload = PushNotificationHelper::createOrderNotification('approved', $orderId);
                $pushHelper->sendToUser($buyerRow['buyer_id'], $payload, 'order');
            }

            echo json_encode([
                'success' => true,
                'message' => 'Order approved successfully'
            ]);

        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function rejectOrder($orderId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }
    
        $reason = trim($_POST['reason'] ?? '');
        if (empty($reason)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Rejection reason is required']);
            return;
        }
    
        try {
            $this->pdo->beginTransaction();
    
            $stmt = $this->pdo->prepare('
                SELECT order_id, buyer_id, total_price, status 
                FROM "order" 
                WHERE order_id = ? AND store_id = ? AND status = ?
            ');
            $stmt->execute([$orderId, $storeId, 'waiting_approval']);
            
            $order = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$order) {
                throw new Exception('Order not found or not in waiting approval status');
            }
    
            $stmt = $this->pdo->prepare('
                UPDATE "user" 
                SET balance = balance + ?, updated_at = NOW() 
                WHERE user_id = ?
            ');
            $stmt->execute([$order['total_price'], $order['buyer_id']]);
    
            $stmt = $this->pdo->prepare('
                UPDATE "order" 
                SET status = ?, reject_reason = ?
                WHERE order_id = ?
            ');
            $stmt->execute(['rejected', $reason, $orderId]);
    
            $restoreStockStmt = $this->pdo->prepare('
                UPDATE product p
                SET stock = stock + oi.quantity
                FROM order_items oi
                WHERE p.product_id = oi.product_id 
                AND oi.order_id = ?
            ');
            $restoreStockStmt->execute([$orderId]);

            $this->pdo->commit();

            // Send push notification to buyer
            $pushHelper = new PushNotificationHelper();
            $payload = PushNotificationHelper::createOrderNotification('rejected', $orderId, $reason);
            $pushHelper->sendToUser($order['buyer_id'], $payload, 'order');

            echo json_encode([
                'success' => true,
                'message' => 'Order rejected and buyer refunded successfully. Total refund: Rp ' . number_format($order['total_price'], 0, ',', '.')
            ]);
    
        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function shipOrder($orderId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $deliveryTime = trim($_POST['delivery_time'] ?? '');
        if (empty($deliveryTime)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Delivery time is required']);
            return;
        }

        try {
            $this->pdo->beginTransaction();

            $stmt = $this->pdo->prepare('
                SELECT order_id, status 
                FROM "order" 
                WHERE order_id = ? AND store_id = ? AND status = ?
            ');
            $stmt->execute([$orderId, $storeId, 'approved']);
            
            if (!$stmt->fetch()) {
                throw new Exception('Order not found or not in approved status');
            }

            $stmt = $this->pdo->prepare('
                UPDATE "order" 
                SET status = ?, delivery_time = ?
                WHERE order_id = ?
            ');
            $stmt->execute(['on_delivery', $deliveryTime, $orderId]);

            // Get buyer_id for notification
            $buyerStmt = $this->pdo->prepare('SELECT buyer_id FROM "order" WHERE order_id = ?');
            $buyerStmt->execute([$orderId]);
            $buyerRow = $buyerStmt->fetch(PDO::FETCH_ASSOC);

            $this->pdo->commit();

            // Send push notification to buyer
            if ($buyerRow) {
                $pushHelper = new PushNotificationHelper();
                $payload = PushNotificationHelper::createOrderNotification('on_delivery', $orderId, $deliveryTime);
                $pushHelper->sendToUser($buyerRow['buyer_id'], $payload, 'order');
            }

            echo json_encode([
                'success' => true,
                'message' => 'Order shipped successfully'
            ]);

        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function receiveOrder($orderId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        try {
            $this->pdo->beginTransaction();

            // Get order details
            $stmt = $this->pdo->prepare('
                SELECT o.order_id, o.total_price, o.status, s.user_id as seller_user_id
                FROM "order" o 
                JOIN "store" s ON o.store_id = s.store_id
                WHERE o.order_id = ? AND o.store_id = ? AND o.status = ?
            ');
            $stmt->execute([$orderId, $storeId, 'on_delivery']);
            
            $order = $stmt->fetch(PDO::FETCH_ASSOC);
            if (!$order) {
                throw new Exception('Order not found or not in delivery status');
            }

            // Update order status to received
            $stmt = $this->pdo->prepare('
                UPDATE "order" 
                SET status = ?, received_at = NOW(), updated_at = NOW() 
                WHERE order_id = ?
            ');
            $stmt->execute(['received', $orderId]);

            // Credit seller balance
            $stmt = $this->pdo->prepare('
                UPDATE "user" 
                SET balance = balance + ?, updated_at = NOW() 
                WHERE user_id = ?
            ');
            $stmt->execute([$order['total_price'], $order['seller_user_id']]);

            // Get buyer_id for notification
            $buyerStmt = $this->pdo->prepare('SELECT buyer_id FROM "order" WHERE order_id = ?');
            $buyerStmt->execute([$orderId]);
            $buyerRow = $buyerStmt->fetch(PDO::FETCH_ASSOC);

            $this->pdo->commit();

            // Send push notification to buyer
            if ($buyerRow) {
                $pushHelper = new PushNotificationHelper();
                $payload = PushNotificationHelper::createOrderNotification('received', $orderId);
                $pushHelper->sendToUser($buyerRow['buyer_id'], $payload, 'order');
            }

            echo json_encode([
                'success' => true,
                'message' => 'Order marked as received, seller credited'
            ]);

        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

}

// Route handling
$method = $_SERVER['REQUEST_METHOD'];
$pathInfo = $_SERVER['PATH_INFO'] ?? '';
$segments = array_filter(explode('/', $pathInfo));
$action = $_GET['action'] ?? '';

$controller = new OrderController();

switch ($method) {
    case 'GET':
        if (!empty($segments) && is_numeric(end($segments))) {
            $controller->getOrder(end($segments));
        } else {
            $controller->getOrders();
        }
        break;
    case 'POST':
        if (!empty($segments) && is_numeric(end($segments))) {
            $orderId = end($segments);
            switch ($action) {
                case 'approve':
                    $controller->approveOrder($orderId);
                    break;
                case 'reject':
                    $controller->rejectOrder($orderId);
                    break;
                case 'ship':
                    $controller->shipOrder($orderId);
                    break;
                case 'receive':  
                    $controller->receiveOrder($orderId);
                    break;
                default:
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => 'Invalid action']);
            }
        } else {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Order ID required']);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
}
?>