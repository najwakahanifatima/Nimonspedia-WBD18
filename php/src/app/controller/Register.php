<?php
session_start();
require_once __DIR__ . '/../model/database.php';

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
        throw new Exception('All fields are required');
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Invalid email format');
    }

    if (strlen($password) < 8) {
        throw new Exception('Password must be at least 8 characters');
    }

    if ($password !== $confirmPassword) {
        throw new Exception('Passwords do not match');
    }

    if (!in_array($role, ['BUYER', 'SELLER'])) {
        throw new Exception('Invalid role selected');
    }

    if ($role === 'SELLER') {
        if (empty($storeName)) {
            throw new Exception('Store name is required for sellers');
        }
        if (strlen($storeName) > 16) {
            throw new Exception('Store name must not exceed 16 characters');
        }
        if (empty($storeDescription)) {
            throw new Exception('Store description is required for sellers');
        }
    }

    $db = new Database();
    $pdo = $db->connect();

    $stmt = $pdo->prepare('SELECT user_id FROM "user" WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        throw new Exception('Email already registered');
    }

    if ($role === 'SELLER') {
        $stmt = $pdo->prepare('SELECT store_id FROM "store" WHERE store_name = ?');
        $stmt->execute([$storeName]);
        if ($stmt->fetch()) {
            throw new Exception('Store name already exists');
        }
    }

    $pdo->beginTransaction();

    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    
    $sql = 'INSERT INTO "user" (email, password, role, name, address, balance, created_at, updated_at) 
            VALUES (?, ?, ?, ?, ?, 0, NOW(), NOW()) 
            RETURNING user_id, email, role, name';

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
        throw new Exception('Registration failed');
    }

    if ($role === 'SELLER') {
        $storeSql = 'INSERT INTO "store" (user_id, store_name, store_description, balance, created_at, updated_at)
                     VALUES (?, ?, ?, 0, NOW(), NOW())
                     RETURNING store_id';
        
        $storeStmt = $pdo->prepare($storeSql);
        $storeStmt->execute([
            $result['user_id'],
            $storeName,
            $storeDescription
        ]);

        $storeResult = $storeStmt->fetch();
        if (!$storeResult) {
            throw new Exception('Store creation failed');
        }
    }

    $pdo->commit();

    $_SESSION['user_id'] = $result['user_id'];
    $_SESSION['email'] = $result['email'];
    $_SESSION['role'] = $result['role'];
    $_SESSION['name'] = $result['name'];

    echo json_encode([
        'success' => true,
        'message' => 'Registration successful',
        'user_id' => $result['user_id'],
        'redirect' => $role === 'SELLER' ? '/seller/dashboard' : '/public/buyer.php'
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