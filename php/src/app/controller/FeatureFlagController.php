<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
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

    // GET /api/user/feature/{featureName}
    if ($method === 'GET' && preg_match('/^\/api\/user\/feature\/([a-z_]+)/', $path, $matches)) {
        $featureName = $matches[1];

        $validFeatures = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];
        if (!in_array($featureName, $validFeatures)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid feature name']);
            exit;
        }

        // check global feature flag 
        $globalQuery = "SELECT is_enabled FROM user_feature_access 
                       WHERE user_id IS NULL AND feature_name = ?";
        $stmt = $pdo->prepare($globalQuery);
        $stmt->execute([$featureName]);
        $globalFeature = $stmt->fetch(PDO::FETCH_ASSOC);

        // check user-specific feature flag
        $userQuery = "SELECT is_enabled FROM user_feature_access 
                     WHERE user_id = ? AND feature_name = ?";
        $stmt = $pdo->prepare($userQuery);
        $stmt->execute([$userId, $featureName]);
        $userFeature = $stmt->fetch(PDO::FETCH_ASSOC);

        // determine enabled status - user flag
        $enabled = true;
        $reason = null;

        if ($userFeature !== false) {
            $enabled = $userFeature['is_enabled'];
        } else if ($globalFeature !== false) {
            $enabled = $globalFeature['is_enabled'];
        }

        echo json_encode([
            'success' => true,
            'enabled' => $enabled,
            'feature' => $featureName
        ]);
        exit;
    }

    // GET /api/user/features - get all feature flags for user
    if ($method === 'GET' && $path === '/api/user/features') {
        $query = "SELECT 
            COALESCE(ufa.feature_name, 'chat_enabled') as feature_name,
            COALESCE(ufa.is_enabled, true) as is_enabled
        FROM (
            SELECT DISTINCT feature_name FROM user_feature_access
            UNION ALL
            SELECT 'checkout_enabled'
            UNION ALL
            SELECT 'chat_enabled'
            UNION ALL
            SELECT 'auction_enabled'
        ) features
        LEFT JOIN user_feature_access ufa ON ufa.feature_name = features.feature_name AND ufa.user_id = ?
        GROUP BY features.feature_name, ufa.feature_name, ufa.is_enabled";

        $stmt = $pdo->prepare($query);
        $stmt->execute([$userId]);
        $features = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $result = [];
        foreach ($features as $feature) {
            $result[$feature['feature_name']] = $feature['is_enabled'];
        }

        echo json_encode([
            'success' => true,
            'data' => $result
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
