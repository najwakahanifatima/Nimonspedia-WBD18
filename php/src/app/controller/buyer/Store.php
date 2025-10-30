<?php
require_once __DIR__ . '/../../model/database.php';

header('Content-Type: application/json; charset=utf-8');
$action = $_GET['action'] ?? '';

try {
    $db = new Database();
    $pdo = $db->connect();
    switch ($action) {
        case 'get':
            # get all store related data for store page
            $id = $_GET['id'] ?? null;
            if ($id) {
                # first query (info store)
                $stmt = $pdo->prepare('
                    SELECT store_id, store_name, store_description, store_logo_path
                    FROM store
                    WHERE store_id = :id
                ');
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->execute();
                $infos = $stmt->fetch(PDO::FETCH_ASSOC);
                
                # second query (store's product info)
                $stmt_p = $pdo->prepare('
                    SELECT p.*,  c.name AS category_name
                    FROM product p
                    JOIN category_item ct ON p.product_id = ct.product_id
                    JOIN category c ON ct.category_id = c.category_id
                    JOIN store st ON st.store_id = p.store_id
                    WHERE st.store_id = :id
                ');

                $stmt_p->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt_p->execute();
                $products = $stmt_p->fetchAll(PDO::FETCH_ASSOC);

                echo json_encode([
                    'success' => true,
                    'message' => 'Retrieved Store Information',
                    'info' => $infos,
                    'products' => $products
                ]);
            } else {
                echo json_encode([
                    'success' => false,
                    'message' => 'No ID detected.'
                ]);
            }
            break;

        case 'add':
            break;
        
        case 'delete':
            break;

        default:
         echo json_encode(['error' => 'Invalid Action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);

}
?>