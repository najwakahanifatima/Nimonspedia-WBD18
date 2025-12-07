<?php
session_start();
require_once __DIR__ . '/../middleware/authMiddleware.php';
require_once __DIR__ . '/../model/Database.php';

header('Content-Type: application/json');
AuthMiddleware::check();

$user = AuthMiddleware::getUser();
$userId = $user['user_id'];

$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

try {
    $db = new Database();
    $pdo = $db->connect();

    // POST /api/push/subscribe - subscribe to push notifications
    if ($method === 'POST' && $path === '/api/push/subscribe') {
        $body = json_decode(file_get_contents('php://input'), true);

        if (!isset($body['subscription']) || !isset($body['subscription']['endpoint'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid subscription data']);
            exit;
        }

        $subscription = $body['subscription'];
        $endpoint = $subscription['endpoint'];
        $p256dh = $subscription['keys']['p256dh'] ?? null;
        $auth = $subscription['keys']['auth'] ?? null;

        if (!$p256dh || !$auth) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing push subscription keys']);
            exit;
        }

        // check if subscription already exists
        $checkQuery = "SELECT subscription_id FROM push_subscriptions WHERE user_id = ? AND endpoint = ?";
        $stmt = $pdo->prepare($checkQuery);
        $stmt->execute([$userId, $endpoint]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($existing) {
            // update existing subscription
            $updateQuery = "UPDATE push_subscriptions SET p256dh_key = ?, auth_key = ? WHERE subscription_id = ?";
            $stmt = $pdo->prepare($updateQuery);
            $stmt->execute([$p256dh, $auth, $existing['subscription_id']]);
        } else {
            // insert new subscription
            $insertQuery = "INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key, created_at)
                           VALUES (?, ?, ?, ?, NOW())";
            $stmt = $pdo->prepare($insertQuery);
            $stmt->execute([$userId, $endpoint, $p256dh, $auth]);
        }

        echo json_encode([
            'success' => true,
            'message' => 'Subscription saved'
        ]);
        exit;
    }

    // POST /api/push/unsubscribe - unsubscribe from push notifications
    if ($method === 'POST' && $path === '/api/push/unsubscribe') {
        $body = json_decode(file_get_contents('php://input'), true);

        if (!isset($body['endpoint'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing endpoint']);
            exit;
        }

        $deleteQuery = "DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?";
        $stmt = $pdo->prepare($deleteQuery);
        $stmt->execute([$userId, $body['endpoint']]);

        echo json_encode([
            'success' => true,
            'message' => 'Unsubscribed'
        ]);
        exit;
    }

    // POST /api/push/preferences - update push notification preferences
    if ($method === 'POST' && $path === '/api/push/preferences') {
        $body = json_decode(file_get_contents('php://input'), true);

        // check if preferences exist
        $checkQuery = "SELECT user_id FROM push_preferences WHERE user_id = ?";
        $stmt = $pdo->prepare($checkQuery);
        $stmt->execute([$userId]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($existing) {
            $updateQuery = "UPDATE push_preferences SET 
                           chat_enabled = ?,
                           auction_enabled = ?,
                           order_enabled = ?,
                           updated_at = NOW()
                           WHERE user_id = ?";
            $stmt = $pdo->prepare($updateQuery);
            $stmt->execute([
                $body['chat_enabled'] ?? true,
                $body['auction_enabled'] ?? true,
                $body['order_enabled'] ?? true,
                $userId
            ]);
        } else {
            $insertQuery = "INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled, updated_at)
                           VALUES (?, ?, ?, ?, NOW())";
            $stmt = $pdo->prepare($insertQuery);
            $stmt->execute([
                $userId,
                $body['chat_enabled'] ?? true,
                $body['auction_enabled'] ?? true,
                $body['order_enabled'] ?? true
            ]);
        }

        echo json_encode([
            'success' => true,
            'message' => 'Preferences updated'
        ]);
        exit;
    }

    // GET /api/push/preferences - get push notification preferences
    if ($method === 'GET' && $path === '/api/push/preferences') {
        $query = "SELECT chat_enabled, auction_enabled, order_enabled FROM push_preferences WHERE user_id = ?";
        $stmt = $pdo->prepare($query);
        $stmt->execute([$userId]);
        $preferences = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$preferences) {
            $preferences = [
                'chat_enabled' => true,
                'auction_enabled' => true,
                'order_enabled' => true
            ];
        }

        echo json_encode([
            'success' => true,
            'data' => $preferences
        ]);
        exit;
    }

    // unmatched routes
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Endpoint not found']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>
