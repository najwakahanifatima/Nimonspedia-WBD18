<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__ . '/../middleware/authMiddleware.php';
require_once __DIR__ . '/../model/Database.php';

header('Content-Type: application/json');

class ChatController {
    private $nodeBaseUrl = 'http://nodejs:3000/api/chat';

    private function makeNodeRequest(string $method, string $endpoint, $data = null, array $queryParams = []): array {
        $url = $this->nodeBaseUrl . $endpoint;

        // Add query parameters
        if (!empty($queryParams)) {
            $url .= '?' . http_build_query($queryParams);
        }

        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
        curl_setopt($ch, CURLOPT_TIMEOUT, 10);

        // Add body for POST/PUT
        if ($data !== null && in_array($method, ['POST', 'PUT', 'PATCH'])) {
            $jsonData = json_encode($data);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonData);
            curl_setopt($ch, CURLOPT_HTTPHEADER, [
                'Content-Type: application/json',
                'Content-Length: ' . strlen($jsonData)
            ]);
        }

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($response === false) {
            return [
                'success' => false,
                'message' => 'Failed to connect to chat service',
                'http_code' => 503
            ];
        }

        $decoded = json_decode($response, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            return [
                'success' => false,
                'message' => 'Invalid response from chat service',
                'http_code' => 502
            ];
        }

        $decoded['http_code'] = $httpCode;
        return $decoded;
    }

    // GET /api/chat/rooms - Get chat rooms for a user
    public function getChatRooms(): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                return;
            }

            $userId = $_SESSION['user_id'];
            $role = $_SESSION['role'] ?? '';

            $queryParams = [
                'userId' => $userId,
                'role' => $role
            ];

            // If seller, also send storeId
            if ($role === 'SELLER') {
                // Get seller's store_id from database
                $db = new Database();
                $pdo = $db->connect();
                $stmt = $pdo->prepare('SELECT store_id FROM store WHERE user_id = ?');
                $stmt->execute([$userId]);
                $store = $stmt->fetch(PDO::FETCH_ASSOC);

                if (!$store) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => 'Store not found for seller']);
                    return;
                }

                $queryParams['storeId'] = $store['store_id'];
            }

            $result = $this->makeNodeRequest('GET', '/rooms', null, $queryParams);
            http_response_code($result['http_code'] ?? 200);
            unset($result['http_code']);
            echo json_encode($result);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    // POST /api/chat/room - Create or get chat room
    public function createOrGetRoom(): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                return;
            }

            $input = json_decode(file_get_contents('php://input'), true);
            $storeId = $input['storeId'] ?? null;
            $buyerId = $input['buyerId'] ?? null;

            if (!$storeId || !$buyerId) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Missing storeId or buyerId']);
                return;
            }

            $result = $this->makeNodeRequest('POST', '/room', [
                'storeId' => $storeId,
                'buyerId' => $buyerId
            ]);

            http_response_code($result['http_code'] ?? 200);
            unset($result['http_code']);
            echo json_encode($result);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    // POST /api/chat/rooms/{storeId}/{buyerId} - Alternative endpoint to create room
    public function createRoomByParams(int $storeId, int $buyerId): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                return;
            }

            $result = $this->makeNodeRequest('POST', "/rooms/{$storeId}/{$buyerId}");

            http_response_code($result['http_code'] ?? 200);
            unset($result['http_code']);
            echo json_encode($result);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    // GET /api/chat/rooms/{storeId}/{buyerId}/messages - Get messages for a specific room
    public function getMessages(int $storeId, int $buyerId): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                return;
            }

            $limit = $_GET['limit'] ?? 50;
            $offset = $_GET['offset'] ?? 0;
            $beforeMessageId = $_GET['beforeMessageId'] ?? null;

            $queryParams = [
                'limit' => $limit,
                'offset' => $offset
            ];

            if ($beforeMessageId) {
                $queryParams['beforeMessageId'] = $beforeMessageId;
            }

            $result = $this->makeNodeRequest('GET', "/rooms/{$storeId}/{$buyerId}/messages", null, $queryParams);

            http_response_code($result['http_code'] ?? 200);
            unset($result['http_code']);
            echo json_encode($result);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    // GET /api/chat/unread_count - Get total unread count for a user
    public function getUnreadCount(): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                return;
            }

            $userId = $_SESSION['user_id'];
            $role = $_SESSION['role'] ?? '';

            $queryParams = [
                'userId' => $userId,
                'role' => $role
            ];

            // If seller, also send storeId
            if ($role === 'SELLER') {
                $db = new Database();
                $pdo = $db->connect();
                $stmt = $pdo->prepare('SELECT store_id FROM store WHERE user_id = ?');
                $stmt->execute([$userId]);
                $store = $stmt->fetch(PDO::FETCH_ASSOC);

                if ($store) {
                    $queryParams['storeId'] = $store['store_id'];
                }
            }

            $result = $this->makeNodeRequest('GET', '/unread_count', null, $queryParams);
            http_response_code($result['http_code'] ?? 200);
            unset($result['http_code']);
            echo json_encode($result);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    // POST /api/chat/rooms/{storeId}/{buyerId}/upload - Upload image for chat
    public function uploadImage(int $storeId, int $buyerId): void {
        try {
            // Check authentication
            if (!isset($_SESSION['user_id'])) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Authentication required']);
                return;
            }

            // Validate file exists
            if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'No file uploaded']);
                return;
            }

            $file = $_FILES['file'];

            // Validate extension
            $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
            $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

            if (!in_array($ext, $allowed, true)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid file type']);
                return;
            }

            // Prepare upload folder
            $uploadDir = __DIR__ . '/../../public/uploads/chat_images/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            // Unique filename
            $filename = 'chat_' . $storeId . '_' . $buyerId . '_' . time() . '.' . $ext;
            $fullPath = $uploadDir . $filename;
            $relativeUrl = '/public/uploads/chat_images/' . $filename;

            if (!move_uploaded_file($file['tmp_name'], $fullPath)) {
                http_response_code(500);
                echo json_encode(['success' => false, 'message' => 'Failed to save file']);
                return;
            }

            echo json_encode([
                'success' => true,
                'url' => $relativeUrl,
            ]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }
}

// ROUTING
try {
    $method = $_SERVER['REQUEST_METHOD'];
    $controller = new ChatController();

    // Parse path: /api/chat/rooms/{storeId}/{buyerId}/messages
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

    // Remove /api/chat prefix
    $cleanPath = preg_replace('#^/api/chat#', '', $path);
    $pathParts = array_values(array_filter(explode('/', $cleanPath)));

    error_log("=== CHAT CONTROLLER ROUTING ===");
    error_log("Method: $method");
    error_log("Original Path: $path");
    error_log("Clean Path: $cleanPath");
    error_log("Path Parts: " . json_encode($pathParts));

    // Extract storeId, buyerId, and action
    $storeId = null;
    $buyerId = null;
    $action = null;

    // Check for /rooms/{storeId}/{buyerId}
    if (count($pathParts) >= 3 && $pathParts[0] === 'rooms' && is_numeric($pathParts[1]) && is_numeric($pathParts[2])) {
        $storeId = (int)$pathParts[1];
        $buyerId = (int)$pathParts[2];
        $action = $pathParts[3] ?? null; // "messages" or "upload" (opsional)
    }

    error_log("Parsed Store ID: " . ($storeId ?? 'NULL'));
    error_log("Parsed Buyer ID: " . ($buyerId ?? 'NULL'));
    error_log("Parsed Action: " . ($action ?? 'NULL'));

    switch ($method) {
        case 'GET':
            // GET /api/chat/rooms - List all rooms
            if ($cleanPath === '/rooms' || $path === '/api/chat/rooms') {
                error_log("Calling getChatRooms()");
                $controller->getChatRooms();
            }
            // GET /api/chat/unread_count - Get unread count
            elseif ($cleanPath === '/unread_count' || $path === '/api/chat/unread_count') {
                error_log("Calling getUnreadCount()");
                $controller->getUnreadCount();
            }
            // GET /api/chat/rooms/{storeId}/{buyerId}/messages - Get messages
            elseif ($storeId && $buyerId && $action === 'messages') {
                error_log("Calling getMessages($storeId, $buyerId)");
                $controller->getMessages($storeId, $buyerId);
            }
            else {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Endpoint not found']);
            }
            break;

        case 'POST':
            // POST /api/chat/room - Create room (body params)
            if ($cleanPath === '/room' || $path === '/api/chat/room') {
                error_log("Calling createOrGetRoom()");
                $controller->createOrGetRoom();
            }
            // POST /api/chat/rooms/{storeId}/{buyerId} - Create room (URL params)
            elseif ($storeId && $buyerId && !$action) {
                error_log("Calling createRoomByParams($storeId, $buyerId)");
                $controller->createRoomByParams($storeId, $buyerId);
            }
            // POST /api/chat/rooms/{storeId}/{buyerId}/upload - Upload image
            elseif ($storeId && $buyerId && $action === 'upload') {
                error_log("Calling uploadImage($storeId, $buyerId)");
                $controller->uploadImage($storeId, $buyerId);
            }
            else {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Endpoint not found']);
            }
            break;

        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    error_log("ROUTING ERROR: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>
