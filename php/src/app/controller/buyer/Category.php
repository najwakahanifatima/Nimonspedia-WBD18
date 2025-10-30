<?php
require_once __DIR__ . '/../../model/database.php';

header('Content-Type: application/json; charset=utf-8');
$action = $_GET['action'] ?? '';

try {
    $db = new Database();
    $pdo = $db->connect();
    switch ($action) {
        
        case 'list':
            # get all categories
            $stmt = $pdo->query('SELECT * FROM category');
            $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                'success' => true,
                'message' => 'Retrieved All Products',
                'categories' => $categories
            ]);
            break;

        default:
         echo json_encode(['error' => 'Invalid Action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
}
?>