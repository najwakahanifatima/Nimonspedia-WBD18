<?php
session_start();
require_once __DIR__ . '/../model/database.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    
    if (empty($email) || empty($password)) {
        throw new Exception('Email and password are required');
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Invalid email format');
    }
    
    $db = new Database();
    $pdo = $db->connect();
    
    $stmt = $pdo->prepare('SELECT user_id, email, password, role, name, address, balance FROM "user" WHERE email = ?');
    $stmt->execute([$email]);
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$user) {
        throw new Exception('Invalid email or password');
    }
    
    if (!password_verify($password, $user['password'])) {
        throw new Exception('Invalid email or password');
    }
    
    $_SESSION['user_id'] = $user['user_id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['name'] = $user['name'];
    session_write_close();
    
    // SESUAIKAN REDIRECT PATH
    $redirectPath = $user['role'] === 'SELLER' 
        ? '/seller/dashboard'    // SELLER KE DASHBOARD
        : '/public/buyer.php';   // BUYER KE BUYER PAGE
    
    echo json_encode([
        'success' => true,
        'message' => 'Login successful',
        'user' => [
            'user_id' => $user['user_id'],
            'email' => $user['email'],
            'role' => $user['role'],
            'name' => $user['name']
        ],
        'redirect' => $redirectPath
    ]);
    
    exit;
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
    exit;
}
?>