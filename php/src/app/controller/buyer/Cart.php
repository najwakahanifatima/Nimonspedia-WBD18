<?php
require_once __DIR__ . '/../../model/database.php';
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

header('Content-Type: application/json');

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

        case 'count':
            $stmt = $pdo->prepare('SELECT COUNT(*) FROM cart_item WHERE buyer_id = ?');
            $stmt->execute([$buyer_id]);
            $count = $stmt->fetchColumn();
            
            echo json_encode([
                'success' => true,
                'count' => (int)$count
            ]);
            break;

        case 'get':
            $stmt = $pdo->prepare("
                SELECT 
                    ci.cart_item_id,
                    ci.quantity,
                    p.product_id,
                    p.product_name,
                    p.description,
                    p.price,
                    p.main_image_path,
                    s.store_id,
                    s.store_name
                FROM cart_item ci
                JOIN product p ON p.product_id = ci.product_id
                JOIN store s ON s.store_id = p.store_id
                WHERE ci.buyer_id = ?
                ORDER BY s.store_name;
            ");
            $stmt->execute([$buyer_id]);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $cart = [];
            foreach ($rows as $r) {
                $store = $r['store_name'];
                if (!isset($cart[$store])) {
                    $cart[$store] = [
                        'store_id' => $r['store_id'],
                        'store_name' => $r['store_name'],
                        'items' => []
                    ];
                }
                $cart[$store]['items'][] = $r;
            }

            echo json_encode([
                'success' => true,
                'infos' => $cart,
                'buyer_id' => $buyer_id
            ]);
            break;

        case 'add':
            try {
                // Cek status fitur checkout via curl
                $ch = curl_init();
                curl_setopt($ch, CURLOPT_URL, "http://nginx/api/node/admin/feature-access/user/{$buyer_id}/feature/CHECKOUT");
                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
                curl_setopt($ch, CURLOPT_TIMEOUT, 10);
                curl_setopt($ch, CURLOPT_FAILONERROR, false);
                
                $response = @curl_exec($ch);
                $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                $curlError = curl_error($ch);
                curl_close($ch);
                
                if ($response === false || $httpCode !== 200) {
                    // Jika API call gagal, skip check dan lanjut proses
                    error_log("API call failed: HTTP $httpCode, Error: $curlError, Response: $response");
                } else {
                    $featureData = json_decode($response, true);
                    
                    if ($featureData === null) {
                        error_log("Invalid JSON from API: $response");
                    } elseif (!$featureData['isEnabled']) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Fitur checkout sedang dinonaktifkan oleh admin.' . ($featureData['reason'] ? ' Alasan: ' . $featureData['reason'] : '')
                        ]);
                        break;
                    }
                }

                $input = json_decode(file_get_contents("php://input"), true);
                $product_id = $input['product_id'] ?? null;
                $quantity = $input['quantity'] ?? 1;

                if (!$buyer_id || !$product_id) {
                    echo json_encode(['success' => false, 'message' => 'Missing buyer_id or product_id']);
                    break;
                }

                $checkStmt = $pdo->prepare("
                    SELECT cart_item_id, quantity 
                    FROM cart_item 
                    WHERE buyer_id = :buyer_id AND product_id = :product_id
                ");
                $checkStmt->execute([':buyer_id' => $buyer_id, ':product_id' => $product_id]);
                $existing = $checkStmt->fetch(PDO::FETCH_ASSOC);

                if ($existing) {
                    $newQty = $existing['quantity'] + $quantity;
                    $updateStmt = $pdo->prepare("
                        UPDATE cart_item
                        SET quantity = :quantity, updated_at = NOW()
                        WHERE cart_item_id = :id
                    ");
                    $updateStmt->execute([':quantity' => $newQty, ':id' => $existing['cart_item_id']]);
                    echo json_encode(['success' => true, 'message' => 'Quantity updated', 'quantity' => $newQty]);
                } else {
                    $insertStmt = $pdo->prepare("
                        INSERT INTO cart_item (buyer_id, product_id, quantity, created_at, updated_at)
                        VALUES (:buyer_id, :product_id, :quantity, NOW(), NOW())
                    ");
                    $insertStmt->execute([
                        ':buyer_id' => $buyer_id,
                        ':product_id' => $product_id,
                        ':quantity' => $quantity
                    ]);
                    echo json_encode(['success' => true, 'message' => 'Item added']);
                }
            } catch (Exception $e) {
                echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
            }
            break;

        case 'delete':
            try {
                $input = json_decode(file_get_contents("php://input"), true);
                $cart_id = $input['cart_id'] ?? null;

                if (!$cart_id) {
                    echo json_encode(['success' => false, 'message' => 'Missing cart_id']);
                    break;
                }

                $stmt = $pdo->prepare("
                    DELETE FROM cart_item
                    WHERE cart_item_id = :cart_id AND buyer_id = :buyer_id
                ");
                $stmt->execute([
                    ':cart_id' => $cart_id,
                    ':buyer_id' => $buyer_id
                ]);

                echo json_encode([
                    'success' => true,
                    'message' => 'Item removed from cart'
                ]);
            } catch (Exception $e) {
                echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
            }
            break;

        case 'update':
            try {
                $input = json_decode(file_get_contents("php://input"), true);
                $cart_id = $input['cart_id'] ?? null;
                $quantity = $input['quantity'] ?? null;

                if (!$cart_id || !$quantity || $quantity < 1) {
                    echo json_encode(['success' => false, 'message' => 'Invalid cart_id or quantity']);
                    break;
                }

                $stmt = $pdo->prepare("
                    UPDATE cart_item
                    SET quantity = :quantity, updated_at = NOW()
                    WHERE cart_item_id = :cart_id AND buyer_id = :buyer_id
                ");
                $stmt->execute([
                    ':quantity' => $quantity,
                    ':cart_id' => $cart_id,
                    ':buyer_id' => $buyer_id
                ]);

                echo json_encode([
                    'success' => true,
                    'message' => 'Cart item updated',
                    'cart_id' => $cart_id,
                    'new_quantity' => $quantity
                ]);
            } catch (Exception $e) {
                echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
            }
            break;

        case 'checkout':
            try {
                // Cek status fitur checkout
                $ch = curl_init();
                curl_setopt($ch, CURLOPT_URL, "http://nginx/api/node/admin/feature-access/user/{$buyer_id}/feature/CHECKOUT");
                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
                curl_setopt($ch, CURLOPT_TIMEOUT, 10);
                curl_setopt($ch, CURLOPT_FAILONERROR, false);
                
                $response = @curl_exec($ch);
                $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                curl_close($ch);
                
                if ($response !== false && $httpCode === 200) {
                    $featureData = json_decode($response, true);
                    
                    if ($featureData && !$featureData['isEnabled']) {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Fitur checkout sedang dinonaktifkan oleh admin.' . ($featureData['reason'] ? ' Alasan: ' . $featureData['reason'] : '')
                        ]);
                        break;
                    }
                }

                $input = json_decode(file_get_contents("php://input"), true);
                $cartItems = $input['cart'] ?? [];
                $totalFromFrontend = $input['total'] ?? 0; 
                $userId = $buyer_id;
                $address = $input['shippingAddress'] ?? '';
            
                if (empty($cartItems)) {
                    echo json_encode(['success' => false, 'message' => 'Cart is empty']);
                    break;
                }
            
                if (empty($address)) {
                    echo json_encode(['success' => false, 'message' => 'Shipping address is required']);
                    break;
                }
            
                $pdo->beginTransaction();
        
                # Validasi semua products & hitung total dari database
                $productIds = array_column($cartItems, 'product_id');
                $placeholders = str_repeat('?,', count($productIds) - 1) . '?';
                
                $stmt = $pdo->prepare("
                    SELECT product_id, price, stock, product_name, store_id
                    FROM product
                    WHERE product_id IN ($placeholders)
                ");
                $stmt->execute($productIds);
                $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                $productMap = [];
                foreach ($products as $product) {
                    $productMap[$product['product_id']] = $product;
                }
        
                # Validasi dan hitung total yang sebenarnya (hanya harga barang)
                $calculatedTotal = 0;
                $stores = [];
                
                foreach ($cartItems as $item) {
                    $productId = $item['product_id'];
                    
                    if (!isset($productMap[$productId])) {
                        throw new Exception("Product ID {$productId} not found");
                    }
                    
                    $dbProduct = $productMap[$productId];
                    
                    # Validasi stock
                    if ($dbProduct['stock'] < $item['quantity']) {
                        throw new Exception("Stok tidak cukup untuk {$dbProduct['product_name']}. Tersedia: {$dbProduct['stock']}, diminta: {$item['quantity']}");
                    }
                    
                    # Use price dari database
                    $realPrice = $dbProduct['price'];
                    $subtotal = $realPrice * $item['quantity'];
                    $calculatedTotal += $subtotal;
                    
                    # Enrich item dengan data yang benar
                    $item['price'] = $realPrice;
                    $item['subtotal'] = $subtotal;
                    $item['product_name'] = $dbProduct['product_name'];
                    $item['store_id'] = $dbProduct['store_id'];
                    
                    # Group by store
                    $stores[$item['store_id']][] = $item;
                }
        
                # Cek saldo user dengan GRAND TOTAL (yang dikirim frontend)
                $stmt = $pdo->prepare('SELECT balance FROM "user" WHERE user_id = ? FOR UPDATE');
                $stmt->execute([$userId]);
                $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
                if (!$user) {
                    throw new Exception('User not found');
                }
        
                if ($user['balance'] < $totalFromFrontend) {
                    throw new Exception("Saldo tidak cukup. Saldo Anda: Rp " . number_format($user['balance'], 0, ',', '.') . ", Total tagihan: Rp " . number_format($totalFromFrontend, 0, ',', '.'));
                }
        
                # Process orders per store
                $orderIds = [];
                foreach ($stores as $storeId => $items) {
                    # Hitung total per toko (hanya harga barang)
                    $storeTotal = array_sum(array_column($items, 'subtotal'));
                    
                    # Insert order dengan TOTAL PRICE = proporsi dari grand total
                    $storeProportion = $storeTotal / $calculatedTotal;
                    $storeGrandTotal = round($totalFromFrontend * $storeProportion);
                    
                    $stmt = $pdo->prepare('
                        INSERT INTO "order" (buyer_id, store_id, total_price, shipping_address, status, created_at)
                        VALUES (?, ?, ?, ?, ?, NOW())
                        RETURNING order_id
                    ');
                    $stmt->execute([$userId, $storeId, $storeGrandTotal, $address, 'waiting_approval']);
                    $orderId = $stmt->fetchColumn();
                    $orderIds[] = $orderId;
        
                    # Insert order items dan update stock
                    $stmtItem = $pdo->prepare('
                        INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal)
                        VALUES (?, ?, ?, ?, ?)
                    ');
                    
                    $stmtStock = $pdo->prepare('
                        UPDATE product 
                        SET stock = stock - ?, updated_at = NOW() 
                        WHERE product_id = ?
                    ');
        
                    foreach ($items as $item) {
                        # Insert order item
                        $stmtItem->execute([
                            $orderId,
                            $item['product_id'],
                            $item['quantity'],
                            $item['price'],
                            $item['subtotal']
                        ]);
                        
                        # Update stock
                        $stmtStock->execute([
                            $item['quantity'],
                            $item['product_id']
                        ]);
                    }
        
                    # Delete from cart
                    $stmtDeleteCart = $pdo->prepare('DELETE FROM cart_item WHERE cart_item_id IN (' . str_repeat('?,', count($items) - 1) . '?)');
                    $cartItemIds = array_column($items, 'cart_item_id');
                    $stmtDeleteCart->execute($cartItemIds);
                }
        
                $stmt = $pdo->prepare('
                    UPDATE "user" 
                    SET balance = balance - ?, updated_at = NOW() 
                    WHERE user_id = ?
                ');
                $stmt->execute([$totalFromFrontend, $userId]);
        
                $pdo->commit();
        
                echo json_encode([
                    'success' => true,
                    'message' => 'Checkout berhasil',
                    'orders' => $orderIds,
                    'total_paid' => $totalFromFrontend,
                    'remaining_balance' => $user['balance'] - $totalFromFrontend
                ]);
        
            } catch (Exception $e) {
                $pdo->rollBack();
                echo json_encode(['success' => false, 'message' => 'Checkout gagal: ' . $e->getMessage()]);
            }
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Invalid Action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
}
?>