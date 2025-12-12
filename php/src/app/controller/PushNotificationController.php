<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__ . '/../middleware/authMiddleware.php';
require_once __DIR__ . '/../model/Database.php';
require_once __DIR__ . '/../helper/PushNotificationHelper.php';

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
// Use PATH_INFO if set by router, otherwise parse REQUEST_URI
$path = $_SERVER['PATH_INFO'] ?? parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Skip auth check for send-chat, send-auction, send-order endpoints (internal call from Node)
$skipAuthPaths = ['/send-chat', '/send-auction', '/send-order'];
if (!in_array($path, $skipAuthPaths)) {
    AuthMiddleware::check();
    $user = AuthMiddleware::getUser();
    $userId = $user['user_id'];
}

try {
    $db = new Database();
    $pdo = $db->connect();

    // POST /api/push/subscribe - subscribe to push notifications
    if ($method === 'POST' && $path === '/subscribe') {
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
    if ($method === 'POST' && $path === '/unsubscribe') {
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
    if ($method === 'POST' && $path === '/preferences') {
        $body = json_decode(file_get_contents('php://input'), true);

        $chatEnabled = isset($body['chat_enabled']) ? (bool)$body['chat_enabled'] : true;
        $auctionEnabled = isset($body['auction_enabled']) ? (bool)$body['auction_enabled'] : true;
        $orderEnabled = isset($body['order_enabled']) ? (bool)$body['order_enabled'] : true;

        // check if preferences exist
        $checkQuery = "SELECT user_id FROM push_preferences WHERE user_id = ?";
        $stmt = $pdo->prepare($checkQuery);
        $stmt->execute([$userId]);
        $existing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($existing) {
            $updateQuery = "UPDATE push_preferences SET
                           chat_enabled = :chat,
                           auction_enabled = :auction,
                           order_enabled = :order,
                           updated_at = NOW()
                           WHERE user_id = :user_id";
            $stmt = $pdo->prepare($updateQuery);
            $stmt->bindValue(':chat', $chatEnabled, PDO::PARAM_BOOL);
            $stmt->bindValue(':auction', $auctionEnabled, PDO::PARAM_BOOL);
            $stmt->bindValue(':order', $orderEnabled, PDO::PARAM_BOOL);
            $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
        } else {
            $insertQuery = "INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled, updated_at)
                           VALUES (:user_id, :chat, :auction, :order, NOW())";
            $stmt = $pdo->prepare($insertQuery);
            $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
            $stmt->bindValue(':chat', $chatEnabled, PDO::PARAM_BOOL);
            $stmt->bindValue(':auction', $auctionEnabled, PDO::PARAM_BOOL);
            $stmt->bindValue(':order', $orderEnabled, PDO::PARAM_BOOL);
            $stmt->execute();
        }

        echo json_encode([
            'success' => true,
            'message' => 'Preferences updated'
        ]);
        exit;
    }

    // GET /api/push/preferences - get push notification preferences
    if ($method === 'GET' && $path === '/preferences') {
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

    // POST /api/push/send-chat - Send chat notification (internal endpoint from Node.js)
    if ($method === 'POST' && $path === '/send-chat') {
        $body = json_decode(file_get_contents('php://input'), true);

        $recipientUserId = $body['recipientUserId'] ?? null;
        $senderName = $body['senderName'] ?? 'Someone';
        $message = $body['message'] ?? '';
        $storeId = $body['storeId'] ?? null;
        $buyerId = $body['buyerId'] ?? null;

        if (!$recipientUserId || !$storeId || !$buyerId) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing required parameters']);
            exit;
        }

        $pushHelper = new PushNotificationHelper();
        $payload = PushNotificationHelper::createChatNotification($senderName, $message, $storeId, $buyerId);
        $result = $pushHelper->sendToUser($recipientUserId, $payload, 'chat');

        echo json_encode([
            'success' => $result,
            'message' => $result ? 'Notification sent' : 'Failed to send notification'
        ]);
        exit;
    }

    // POST /api/push/send-auction - Send auction notification (internal endpoint)
    if ($method === 'POST' && $path === '/send-auction') {
        $body = json_decode(file_get_contents('php://input'), true);

        $recipientUserId = $body['recipientUserId'] ?? null;
        $type = $body['type'] ?? null;
        $productName = $body['productName'] ?? '';
        $auctionId = $body['auctionId'] ?? null;
        $amount = $body['amount'] ?? 0;
        $minutesLeft = $body['minutesLeft'] ?? 0;

        if (!$recipientUserId || !$type || !$auctionId) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing required parameters']);
            exit;
        }

        error_log('[send-auction] payload: ' . json_encode($body));
        $pushHelper = new PushNotificationHelper();
        switch ($type) {
            case 'outbid':
                $payload = PushNotificationHelper::createOutbidNotification($productName, $amount, $auctionId);
                break;
            case 'win':
                $payload = PushNotificationHelper::createAuctionWinNotification($productName, $amount, $auctionId);
                break;
            case 'ending_soon':
                $payload = PushNotificationHelper::createAuctionEndingSoonNotification($productName, $minutesLeft, $auctionId);
                break;
            case 'started':
                $payload = PushNotificationHelper::createAuctionStartedNotification($productName, $auctionId);
                break;
            default:
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid notification type']);
                exit;
        }
        $result = $pushHelper->sendToUser($recipientUserId, $payload, 'auction');
        error_log('[send-auction] sendToUser result for user ' . $recipientUserId . ': ' . ($result ? 'success' : 'failed'));

        echo json_encode([
            'success' => $result,
            'message' => $result ? 'Notification sent' : 'Failed to send notification'
        ]);
        exit;
    }

    // POST /api/push/send-order - Send order notification (internal endpoint)
    if ($method === 'POST' && $path === '/send-order') {
        $body = json_decode(file_get_contents('php://input'), true);

        $recipientUserId = $body['recipientUserId'] ?? null;
        $orderId = $body['orderId'] ?? null;
        $status = $body['status'] ?? null;
        $additionalInfo = $body['additionalInfo'] ?? null;

        if (!$recipientUserId || !$orderId || !$status) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing required parameters']);
            exit;
        }

        $pushHelper = new PushNotificationHelper();
        $payload = PushNotificationHelper::createOrderNotification($status, $orderId, $additionalInfo);
        $result = $pushHelper->sendToUser($recipientUserId, $payload, 'order');

        echo json_encode([
            'success' => $result,
            'message' => $result ? 'Notification sent' : 'Failed to send notification'
        ]);
        exit;
    }

    // unmatched routes
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Endpoint not found']);

} catch (Exception $e) {
    error_log("Push notification error: " . $e->getMessage());
    error_log("Stack trace: " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>
