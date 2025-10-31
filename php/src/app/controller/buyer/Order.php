<?php
header('Content-Type: application/json');

require_once __DIR__ . '/../../model/database.php';
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';
$user = AuthMiddleware::getUser();

if (!$user) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$buyer_id = $user['user_id'];
$action = $_GET['action'] ?? '';

try {
    $db = new Database();
    $pdo = $db->connect();

    switch ($action) {
        case 'get':
            $stmt = $pdo->prepare('
                SELECT o.order_id, s.store_name, o.shipping_address, o.total_price, o.status, o.created_at AS order_date,
                       oi.quantity, oi.subtotal, oi.price_at_order, o.reject_reason, o.delivery_time,
                       p.product_id, p.product_name, p.main_image_path AS image
                FROM "order" o
                JOIN order_items oi ON o.order_id = oi.order_id
                JOIN product p ON oi.product_id = p.product_id
                JOIN store s ON s.store_id = o.store_id
                WHERE o.buyer_id = :buyer_id
                ORDER BY o.created_at DESC
            ');
            $stmt->execute(['buyer_id' => $buyer_id]);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // grup berdasarkan order
            $orders = [];
            foreach ($rows as $row) {
                $orderId = $row['order_id'];
                if (!isset($orders[$orderId])) {
                    $orders[$orderId] = [
                        'id' => $orderId,
                        'storeName' => $row['store_name'],
                        'total' => (int)$row['total_price'],
                        'status' => $row['status'],
                        'statusText' => getStatusText($row['status']),
                        'statusColor' => getStatusColor($row['status']),
                        'date' => date('d M Y, H:i', strtotime($row['order_date'])),
                        'shippingAddress' => $row['shipping_address'],
                        'rejectReason' => $row['reject_reason'],
                        'deliveryTime' => $row['delivery_time'],
                        'products' => []
                    ];
                }
                $orders[$orderId]['products'][] = [
                    'id' => $row['product_id'],
                    'name' => $row['product_name'],
                    'price' => (int)$row['price_at_order'],
                    'quantity' => (int)$row['quantity'],
                    'subtotal' => (int)$row['subtotal'],
                    'image' => $row['image']
                ];
            }

            echo json_encode(array_values($orders));
            break;

        case 'confirm_received':
            $input = json_decode(file_get_contents("php://input"), true);
            $order_id = $input['id'] ?? null;

            if (!$order_id) {
                echo json_encode(['success' => false, 'message' => 'Missing order ID']);
                break;
            };
            
            $stmt = $pdo->prepare('
                UPDATE "order"
                SET status = \'received\', received_at = NOW()
                WHERE order_id = :id
            ');
            $stmt->bindParam(':id', $order_id, PDO::PARAM_INT);
            $stmt->execute();

            echo json_encode([
                'success' => true,
                'message' => 'Updated order_id ' . $order_id . ' to received'
            ]);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid Action']);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
}

// helper
function getStatusText($status) {
    return match($status) {
        'waiting_approval' => 'Menunggu Konfirmasi',
        'approved' => 'Sedang Diproses',
        'rejected' => 'Ditolak',
        'on_delivery' => 'Sedang Dikirim',
        'received' => 'Diterima',
        default => 'Unknown'
    };
}

function getStatusColor($status) {
    return match($status) {
        'waiting_approval' => 'bg-yellow-100 text-yellow-800',
        'approved' => 'bg-green-100 text-green-800',
        'rejected' => 'bg-red-100 text-red-800',
        'on_delivery' => 'bg-blue-100 text-blue-800',
        'received' => 'bg-green-100 text-green-800',
        default => ''
    };
}
?>