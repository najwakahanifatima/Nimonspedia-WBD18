<?php
require_once __DIR__ . '/../../model/database.php';
require_once __DIR__ . '/../../middleware/authMiddleware.php';
$user = AuthMiddleware::getUser();

if (!$user) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$buyer_id = $user['user_id'];

$data = json_decode(file_get_contents('php://input'), true);
$items = $data['items'] ?? [];

if(empty($items)){
    echo json_encode([]);
    exit;
}

$db = new Database();
$pdo = $db->connect();

// Semua cart_item_id
$ids = array_column($items, 'cart_item_id');

// Buat placeholders untuk prepared statement
$in  = str_repeat('?,', count($ids)-1) . '?';

// Gabungan cart_item + product + store
$stmt = $pdo->prepare("
    SELECT 
        ci.cart_item_id,
        ci.quantity as db_quantity,
        p.product_id,
        p.product_name,
        p.description,
        p.price,
        p.main_image_path,
        s.store_id,
        s.store_name
    FROM cart_item ci
    JOIN product p ON ci.product_id = p.product_id
    JOIN store s ON p.store_id = s.store_id
    WHERE ci.cart_item_id IN ($in) AND ci.buyer_id = ?
");
$stmt->execute([...$ids, $buyer_id]);
$cartData = $stmt->fetchAll(PDO::FETCH_ASSOC);

$stmt2 = $pdo->prepare('
    SELECT 
        name,
        address,
        balance
    FROM "user"
    WHERE user_id = ?;
');

$stmt2->execute([$buyer_id]);
$userData = $stmt2->fetch(PDO::FETCH_ASSOC);

// Gabungan quantity dan notes dari request
foreach($cartData as &$item){
    foreach($items as $selected){
        if($selected['cart_item_id'] == $item['cart_item_id']){
            $item['quantity'] = $selected['quantity'];
            $item['notes'] = $selected['notes'] ?? '';
        }
    }
}

// kirim balik ke checkout.js
echo json_encode([
    'success' => true,
    'infos' => $cartData,
    'userData' => $userData
]);

?>