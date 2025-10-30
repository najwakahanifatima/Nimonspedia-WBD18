<?php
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
        case 'update-address':
            $id = $buyer_id;
            $input= json_decode(file_get_contents('php://input'), true);
            $newAddress = trim($input['address'] ?? '');
            if (empty($newAddress)) {
                echo json_encode(['success' => false, 'message' => 'Address cannot be empty']);
                exit;
            }
            $stmt = $pdo->prepare('
                UPDATE "user"
                SET address = :newAddress
                WHERE user_id = :id
            ');
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            $stmt->bindParam(':newAddress', $newAddress, PDO::PARAM_STR);
            $stmt->execute();

            echo json_encode([
                'success' => true,
                'message' => 'Changed user address to ' . $newAddress . ' on id ' . $id
            ]);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid Action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
}
?>
