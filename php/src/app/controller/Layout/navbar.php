<?php
session_start();
require_once __DIR__ . '/../../model/database.php';

header('Content-Type: application/json');

$db = new Database();
$pdo = $db->connect();

// ⚠️ CRITICAL: Read raw input ONCE at the start!
$rawInput = file_get_contents('php://input');

// DEBUG LOGGING
error_log("========== NAVBAR.PHP DEBUG ==========");
error_log("REQUEST_METHOD: " . $_SERVER['REQUEST_METHOD']);
error_log("CONTENT_TYPE: " . ($_SERVER['CONTENT_TYPE'] ?? 'not set'));
error_log("POST data: " . json_encode($_POST));
error_log("RAW input: " . $rawInput);
error_log("RAW input length: " . strlen($rawInput));
error_log("======================================");

if (!isset($_SESSION['user_id']) || !isset($_SESSION['role'])) {
    echo json_encode(['success' => false, 'message' => 'Not authenticated']);
    exit;
}

$user_id = $_SESSION['user_id'];
$role = $_SESSION['role'];

// ============================================================
// POST REQUEST - TOP-UP WITH MIDTRANS
// ============================================================
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    error_log("✅ POST request detected!");
    
    // Topup balance hanya untuk Buyer
    if ($role !== 'BUYER') {
        echo json_encode(['success' => false, 'message' => 'Top-up hanya untuk buyer']);
        exit;
    }
    
    // Get amount from POST data OR raw input
    $amount = intval($_POST['amount'] ?? 0);
    
    error_log("Amount from \$_POST: $amount");
    
    // If $_POST is empty, parse raw input
    if ($amount === 0 && !empty($rawInput)) {
        error_log("⚠️  \$_POST is empty, parsing raw input");
        
        // Try to parse URL-encoded data
        parse_str($rawInput, $parsedData);
        $amount = intval($parsedData['amount'] ?? 0);
        error_log("Amount from raw input: $amount");
    }
    
    // Validation
    if ($amount < 10000) {
        error_log("❌ Amount too small: $amount");
        echo json_encode(['success' => false, 'message' => 'Minimal top-up Rp 10.000']);
        exit;
    }
    
    if ($amount > 100000000) {
        error_log("❌ Amount too large: $amount");
        echo json_encode(['success' => false, 'message' => 'Maksimal top-up Rp 100.000.000']);
        exit;
    }
    
    error_log("✅ Amount validation passed: $amount");
    
    try {
        // Get user info
        $userStmt = $pdo->prepare('SELECT user_id, name, email FROM "user" WHERE user_id = ?');
        $userStmt->execute([$user_id]);
        $user = $userStmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$user) {
            error_log("❌ User not found: $user_id");
            echo json_encode(['success' => false, 'message' => 'User not found']);
            exit;
        }
        
        error_log("✅ User found: " . $user['name']);
        
        // Generate order ID
        $orderId = 'TOPUP-' . $user_id . '-' . time() . '-' . rand(1000, 9999);
        error_log("✅ Order ID generated: $orderId");
        
        // Save to payment_transactions
        $stmt = $pdo->prepare('
            INSERT INTO payment_transactions (order_id, user_id, transaction_type, amount, status)
            VALUES (?, ?, ?, ?, ?)
        ');
        $stmt->execute([$orderId, $user_id, 'topup', $amount, 'pending']);
        error_log("✅ Transaction saved to DB");
        
        // Call Node.js to create Midtrans transaction
        $nodeApiUrl = 'http://nodejs:3000/api/payment/create';
        $payload = json_encode([
            'orderId' => $orderId,
            'amount' => $amount,
            'customerDetails' => [
                'firstName' => $user['name'],
                'email' => $user['email']
            ],
            'itemDetails' => [[
                'id' => 'topup-balance',
                'price' => $amount,
                'quantity' => 1,
                'name' => 'Top-up Saldo'
            ]],
            'transactionType' => 'topup'
        ]);
        
        error_log("📤 Calling Node.js: $nodeApiUrl");
        error_log("📤 Payload: $payload");
        
        $ch = curl_init($nodeApiUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json',
            'Content-Length: ' . strlen($payload)
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 30);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        $curlErrno = curl_errno($ch);
        curl_close($ch);
        
        error_log("📥 Node.js HTTP Code: $httpCode");
        error_log("📥 Node.js Response: " . substr($response, 0, 500));
        if ($curlError) {
            error_log("❌ cURL Error: $curlError (errno: $curlErrno)");
        }
        
        if ($httpCode !== 200) {
            // Rollback
            $pdo->prepare('DELETE FROM payment_transactions WHERE order_id = ?')->execute([$orderId]);
            
            echo json_encode([
                'success' => false, 
                'message' => 'Failed to create payment gateway',
                'debug' => [
                    'httpCode' => $httpCode, 
                    'error' => $curlError,
                    'errno' => $curlErrno,
                    'response' => substr($response, 0, 200)
                ]
            ]);
            exit;
        }
        
        $result = json_decode($response, true);
        
        if (!$result || !$result['success']) {
            // Rollback
            $pdo->prepare('DELETE FROM payment_transactions WHERE order_id = ?')->execute([$orderId]);
            
            error_log("❌ Node.js returned error: " . ($result['message'] ?? 'unknown'));
            echo json_encode([
                'success' => false, 
                'message' => $result['message'] ?? 'Payment gateway error'
            ]);
            exit;
        }
        
        // Update with snap token
        $pdo->prepare('
            UPDATE payment_transactions 
            SET snap_token = ?, snap_redirect_url = ?, updated_at = NOW()
            WHERE order_id = ?
        ')->execute([
            $result['snapToken'] ?? null,
            $result['redirectUrl'] ?? null,
            $orderId
        ]);
        
        error_log("✅ SUCCESS! Snap token: " . substr($result['snapToken'] ?? 'null', 0, 20));
        
        // SUCCESS - Return Snap Token
        echo json_encode([
            'success' => true,
            'snapToken' => $result['snapToken'] ?? null,
            'redirectUrl' => $result['redirectUrl'] ?? null,
            'orderId' => $orderId,
            'message' => 'Payment gateway ready'
        ]);
        exit; // ⚠️ CRITICAL: exit setelah response!
        
    } catch (Exception $e) {
        error_log('❌ Topup error: ' . $e->getMessage());
        echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
        exit;
    }
}

// ============================================================
// GET REQUEST - GET BALANCE (EXISTING LOGIC)
// ============================================================
error_log("ℹ️  Processing as GET request (default)");

if ($role === 'BUYER') {
    $stmt = $pdo->prepare('SELECT balance FROM "user" WHERE user_id = ?');
    $stmt->execute([$user_id]);
    $balance = $stmt->fetchColumn();
    
    echo json_encode(['success' => true, 'role' => 'BUYER', 'balance' => (int)$balance]);
    exit;
    
} elseif ($role === 'SELLER') {
    $storeStmt = $pdo->prepare('SELECT store_id FROM "store" WHERE user_id = ?');
    $storeStmt->execute([$user_id]);
    $store = $storeStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$store) {
        echo json_encode(['success' => false, 'message' => 'Store not found']);
        exit;
    }
    
    $storeId = $store['store_id'];
    
    // Hitung total revenue
    $revenueStmt = $pdo->prepare('SELECT COALESCE(SUM(total_price), 0) FROM "order" WHERE store_id = ? AND status = ?');
    $revenueStmt->execute([$storeId, 'received']);
    $totalRevenue = $revenueStmt->fetchColumn();
    
    echo json_encode(['success' => true, 'role' => 'SELLER', 'balance' => (int)$totalRevenue]);
    exit;
    
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid role']);
    exit;
}
?>