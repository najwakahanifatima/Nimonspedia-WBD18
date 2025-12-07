<?php
session_start();
require_once __DIR__ . '/../middleware/authMiddleware.php';
require_once __DIR__ . '/../model/ChatModel.php';
require_once __DIR__ . '/../model/Database.php';

header('Content-Type: application/json');

// check authentication
AuthMiddleware::check();

$user   = AuthMiddleware::getUser();
$userId = $user['user_id'];
$role   = $user['role'];

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $path   = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

    $chatModel = new ChatModel();

    // single DB connection for this controller
    $db  = new Database();
    $pdo = $db->connect();

    // helper
    function ensureSellerOwnsStore(PDO $pdo, int $storeId, int $userId): void
    {
        $stmt = $pdo->prepare('SELECT user_id FROM store WHERE store_id = ?');
        $stmt->execute([$storeId]);
        $store = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$store || (int)$store['user_id'] !== $userId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }
    }

    // 1) GET /api/chat/rooms/{storeId}/{buyerId}/messages
    if (
        $method === 'GET' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)\/messages$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        // authorization
        if ($role === 'BUYER' && $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        if ($role === 'SELLER') {
            ensureSellerOwnsStore($pdo, $storeId, $userId);
        }

        // pagination
        $limit  = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
        $offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;

        $messages = $chatModel->getMessages($storeId, $buyerId, $limit, $offset);

        echo json_encode([
            'success' => true,
            'data'    => $messages,
        ]);
        exit;
    }

    // 2) GET /api/chat/rooms/{storeId}/{buyerId}
    if (
        $method === 'GET' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        // authorization
        if ($role === 'BUYER' && $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        if ($role === 'SELLER') {
            ensureSellerOwnsStore($pdo, $storeId, $userId);
        }

        $room = $chatModel->getChatRoomInfo($storeId, $buyerId);

        if (!$room) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Chat room not found']);
            exit;
        }

        echo json_encode(['success' => true, 'data' => $room]);
        exit;
    }

    // 3) POST /api/chat/rooms/{storeId}/{buyerId} (create room – buyer only)
    if (
        $method === 'POST' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        if ($role !== 'BUYER' || $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        $room = $chatModel->getOrCreateChatRoom($storeId, $buyerId);

        echo json_encode(['success' => true, 'data' => $room]);
        exit;
    }

    // 4) POST /api/chat/rooms/{storeId}/{buyerId}/messages
    if (
        $method === 'POST' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)\/messages$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        // authorization
        if ($role === 'BUYER' && $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        if ($role === 'SELLER') {
            ensureSellerOwnsStore($pdo, $storeId, $userId);
        }

        $body = json_decode(file_get_contents('php://input'), true);

        if (!isset($body['message_type']) || !isset($body['content'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Missing fields']);
            exit;
        }

        $messageType = $body['message_type'];
        $content     = $body['content'];
        $productId   = $body['product_id'] ?? null;

        $message = $chatModel->saveMessage(
            $storeId,
            $buyerId,
            $userId,
            $messageType,
            $content,
            $productId
        );

        echo json_encode(['success' => true, 'data' => $message]);
        exit;
    }

    // 5) PUT /api/chat/rooms/{storeId}/{buyerId}/read
    if (
        $method === 'PUT' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)\/read$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        if ($role === 'BUYER' && $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        if ($role === 'SELLER') {
            ensureSellerOwnsStore($pdo, $storeId, $userId);
        }

        $count = $chatModel->markMessagesAsRead($storeId, $buyerId, $userId);

        echo json_encode(['success' => true, 'marked_count' => $count]);
        exit;
    }

    // 6) DELETE /api/chat/rooms/{storeId}/{buyerId} (buyer only)
    if (
        $method === 'DELETE' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        if ($role !== 'BUYER' || $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        $chatModel->deleteChatRoom($storeId, $buyerId);

        echo json_encode(['success' => true, 'message' => 'Chat room deleted']);
        exit;
    }

    // 7) GET /api/chat/rooms (room list)
    if ($method === 'GET' && $path === '/api/chat/rooms') {
        $rooms = $chatModel->getChatRooms($userId, $role);

        echo json_encode(['success' => true, 'data' => $rooms]);
        exit;
    }


    // 8) POST /api/chat/rooms/{storeId}/{buyerId}/upload
    if (
        $method === 'POST' &&
        preg_match('/^\/api\/chat\/rooms\/(\d+)\/(\d+)\/upload$/', $path, $matches)
    ) {
        $storeId = (int)$matches[1];
        $buyerId = (int)$matches[2];

        // authorization
        if ($role === 'BUYER' && $userId !== $buyerId) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit;
        }

        if ($role === 'SELLER') {
            ensureSellerOwnsStore($pdo, $storeId, $userId);
        }

        // validate file exists
        if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'No file uploaded']);
            exit;
        }

        $file = $_FILES['file'];

        // validate extension
        $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        $ext     = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

        if (!in_array($ext, $allowed, true)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid file type']);
            exit;
        }

        // prepare upload folder
        $uploadDir = __DIR__ . '/../../public/uploads/chat_images/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        // unique filename
        $filename    = 'chat_' . $storeId . '_' . $buyerId . '_' . time() . '.' . $ext;
        $fullPath    = $uploadDir . $filename;
        $relativeUrl = '/public/uploads/chat_images/' . $filename;

        if (!move_uploaded_file($file['tmp_name'], $fullPath)) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to save file']);
            exit;
        }

        echo json_encode([
            'success' => true,
            'url'     => $relativeUrl,
        ]);
        exit;
    }

    // 9) GET /api/chat/unread_count
    if ($method === 'GET' && $path === '/api/chat/unread_count') {

        $count = $chatModel->getUnreadCount($userId);

        echo json_encode([
            'success' => true,
            'unread'  => (int)$count,
        ]);
        exit;
    }


    // 404 fallback
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Endpoint not found']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage(),
    ]);
}
