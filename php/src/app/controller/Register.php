<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__.'/../model/database.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$pdo = null;

try {
    $name = trim($_POST['name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';
    $role = trim($_POST['role'] ?? '');
    $address = trim($_POST['address'] ?? '');
    
    $storeName = trim($_POST['store_name'] ?? '');
    $storeDescription = trim($_POST['store_description'] ?? '');

    if (empty($name) || empty($email) || empty($password) || empty($role) || empty($address)) {
        throw new Exception('Semua field wajib diisi');
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Format email tidak valid');
    }

    if (strlen($password) < 8) {
        throw new Exception('Password minimal 8 karakter');
    }

    if ($password !== $confirmPassword) {
        throw new Exception('Password tidak cocok');
    }

    if ($role !== 'BUYER') {
        throw new Exception('Role tidak valid');
    }

    $db = new Database();
    $pdo = $db->connect();

    $stmt = $pdo->prepare('SELECT user_id FROM "user" WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        throw new Exception('Email sudah terdaftar');
    }

    $pdo->beginTransaction();

    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    
    $sql = 'INSERT INTO "user" (email, password, role, name, address, balance, created_at, updated_at) 
            VALUES (?, ?, ?, ?, ?, 0, NOW(), NOW()) 
            RETURNING user_id, email, role, name, address';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        $email,
        $hashedPassword,
        $role,
        $name,
        $address
    ]);

    $result = $stmt->fetch();
    
    if (!$result) {
        throw new Exception('Registrasi gagal');
    }

    $pdo->commit();

    $_SESSION['user_id'] = $result['user_id'];
    $_SESSION['email'] = $result['email'];
    $_SESSION['role'] = $result['role'];
    $_SESSION['name'] = $result['name'];
    $_SESSION['address'] = $result['address'];

    echo json_encode([
        'success' => true,
        'message' => 'Registration successful',
        'user_id' => $result['user_id'],
        'redirect' => $role === 'SELLER' ? '/seller/dashboard' : '/explore'
    ]);

} catch (Exception $e) {
    if ($pdo && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>