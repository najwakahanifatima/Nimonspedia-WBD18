<?php
require_once __DIR__ . '/../middleware/authMiddleware.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

if (AuthMiddleware::isAuthenticated()) {
    $user = AuthMiddleware::getUser();
    
    echo json_encode([
        'authenticated' => true,
        'user' => $user
    ]);
} else {
    echo json_encode([
        'authenticated' => false
    ]);
}
?>