<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header('Content-Type: application/json');

require_once __DIR__ . '/../../middleware/authMiddleware.php';
require_once __DIR__ . '/../../model/Database.php';

AuthMiddleware::check();
AuthMiddleware::checkBuyer();

$user = AuthMiddleware::getUser();
$userId = $user['user_id'];

try {
    $db = new Database();
    $pdo = $db->connect();

    // get all stores
    $query = "SELECT 
        s.store_id,
        s.store_name,
        s.store_description,
        s.store_logo_path,
        u.user_id as seller_id,
        u.name as seller_name
    FROM store s
    JOIN \"user\" u ON s.user_id = u.user_id
    WHERE s.user_id != ?
    ORDER BY s.store_name ASC";

    $stmt = $pdo->prepare($query);
    $stmt->execute([$userId]);
    $stores = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'data' => $stores
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>
