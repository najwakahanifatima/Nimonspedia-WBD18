<?php
// NO WHITESPACE BEFORE THIS!

// Headers FIRST
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-cache, must-revalidate');

// Turn off error display
ini_set('display_errors', '0');
error_reporting(E_ALL);

// Start output buffering
ob_start();

require_once __DIR__ . '/../../model/Database.php';

error_log("=== PaymentController Loaded ===");
error_log("Method: " . $_SERVER['REQUEST_METHOD']);
error_log("URI: " . $_SERVER['REQUEST_URI']);
error_log("Session ID: " . session_id());

class PaymentController {
    private $pdo;
    
    public function __construct() {
        try {
            $db = new Database();
            $this->pdo = $db->connect();
        } catch (Exception $e) {
            $this->sendJsonError(500, 'Database connection failed');
            exit;
        }
    }
    
    private function sendJsonError($code, $message, $debug = null) {
        ob_clean(); // Clear any output
        http_response_code($code);
        $response = ['success' => false, 'message' => $message];
        if ($debug) $response['debug'] = $debug;
        echo json_encode($response);
        exit;
    }
    
    private function sendJsonSuccess($data) {
        ob_clean(); // Clear any output
        http_response_code(200);
        echo json_encode(['success' => true, 'data' => $data]);
        exit;
    }
    
    public function createTopup() {
        try {
            error_log("🔵 createTopup() called");
            error_log("Content-Type: " . ($_SERVER['CONTENT_TYPE'] ?? 'not set'));
            error_log("Content-Length: " . ($_SERVER['CONTENT_LENGTH'] ?? 'not set'));
            
            // Get input
            $rawInput = file_get_contents('php://input');
            error_log("Raw input length: " . strlen($rawInput));
            error_log("Raw input: " . $rawInput);
            
            if (empty($rawInput)) {
                $this->sendJsonError(400, 'Empty request body', [
                    'content_type' => $_SERVER['CONTENT_TYPE'] ?? null,
                    'content_length' => $_SERVER['CONTENT_LENGTH'] ?? null,
                    'request_method' => $_SERVER['REQUEST_METHOD']
                ]);
            }
            
            // Check auth
            if (!isset($_SESSION['user_id'])) {
                error_log("❌ No user_id in session");
                $this->sendJsonError(401, 'Unauthorized - No session');
            }
            
            if ($_SESSION['role'] !== 'BUYER') {
                error_log("❌ Not a BUYER");
                $this->sendJsonError(401, 'Unauthorized - Not a buyer');
            }
            
            $userId = $_SESSION['user_id'];
            error_log("✅ User ID: $userId");
            
            // Get input
            $rawInput = file_get_contents('php://input');
            error_log("Raw input: $rawInput");
            
            $input = json_decode($rawInput, true);
            
            if (json_last_error() !== JSON_ERROR_NONE) {
                $this->sendJsonError(400, 'Invalid JSON: ' . json_last_error_msg());
            }
            
            $amount = (int)($input['amount'] ?? 0);
            
            // Validation
            if ($amount < 10000) {
                $this->sendJsonError(400, 'Minimal top-up Rp 10.000');
            }
            
            if ($amount > 100000000) {
                $this->sendJsonError(400, 'Maksimal top-up Rp 100.000.000');
            }
            
            // Get user
            $userStmt = $this->pdo->prepare('
                SELECT user_id, name, email 
                FROM "user" 
                WHERE user_id = ?
            ');
            $userStmt->execute([$userId]);
            $user = $userStmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$user) {
                $this->sendJsonError(404, 'User not found');
            }
            
            // Generate order ID
            $orderId = 'TOPUP-' . $userId . '-' . time() . '-' . rand(1000, 9999);
            
            // Save to DB
            $stmt = $this->pdo->prepare('
                INSERT INTO payment_transactions (
                    order_id, user_id, transaction_type, amount, status
                ) VALUES (?, ?, ?, ?, ?)
            ');
            $stmt->execute([$orderId, $userId, 'topup', $amount, 'pending']);
            
            // Call Node.js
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
            
            $ch = curl_init($nodeApiUrl);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Content-Length: ' . strlen($payload)
            ]);
            curl_setopt($ch, CURLOPT_TIMEOUT, 30);
            
            $response = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlError = curl_error($ch);
            curl_close($ch);
            
            if ($httpCode !== 200) {
                // Rollback
                $this->pdo->prepare('DELETE FROM payment_transactions WHERE order_id = ?')
                          ->execute([$orderId]);
                
                $this->sendJsonError(500, 'Failed to create payment', [
                    'httpCode' => $httpCode,
                    'curlError' => $curlError
                ]);
            }
            
            $result = json_decode($response, true);
            
            if (!$result || !$result['success']) {
                // Rollback
                $this->pdo->prepare('DELETE FROM payment_transactions WHERE order_id = ?')
                          ->execute([$orderId]);
                
                $this->sendJsonError(500, $result['message'] ?? 'Payment creation failed');
            }
            
            // Update with snap token
            $this->pdo->prepare('
                UPDATE payment_transactions 
                SET snap_token = ?, snap_redirect_url = ?, updated_at = NOW()
                WHERE order_id = ?
            ')->execute([
                $result['snapToken'] ?? null,
                $result['redirectUrl'] ?? null,
                $orderId
            ]);
            
            // Success!
            $this->sendJsonSuccess([
                'orderId' => $orderId,
                'snapToken' => $result['snapToken'] ?? null,
                'redirectUrl' => $result['redirectUrl'] ?? null
            ]);
            
        } catch (Exception $e) {
            error_log('❌ Exception: ' . $e->getMessage());
            $this->sendJsonError(500, 'Server error');
        }
    }
    
    public function getStatus($orderId) {
        if (!isset($_SESSION['user_id'])) {
            $this->sendJsonError(401, 'Unauthorized');
        }
        
        $stmt = $this->pdo->prepare('
            SELECT * FROM payment_transactions 
            WHERE order_id = ? AND user_id = ?
        ');
        $stmt->execute([$orderId, $_SESSION['user_id']]);
        $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$transaction) {
            $this->sendJsonError(404, 'Transaction not found');
        }
        
        $this->sendJsonSuccess($transaction);
    }
}

// ===============================================
// ROUTER
// ===============================================
$controller = new PaymentController();
$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

error_log("🔵 PaymentController Router: $method $uri");

// Handle POST create topup
if ($method === 'POST' && $uri === '/api/payment/topup/create') {
    error_log("✅ Route matched: create topup");
    $controller->createTopup();
} 
// Handle GET status
elseif ($method === 'GET' && preg_match('#^/api/payment/status/(.+)$#', $uri, $matches)) {
    error_log("✅ Route matched: get status");
    $controller->getStatus($matches[1]);
} 
// Fallback
else {
    error_log("❌ No route match in PaymentController. Method: $method, URI: $uri");
    ob_clean();
    http_response_code(404);
    echo json_encode([
        'success' => false, 
        'message' => 'Payment endpoint not found',
        'uri' => $uri,
        'method' => $method
    ]);
}

// End output buffering
ob_end_flush();