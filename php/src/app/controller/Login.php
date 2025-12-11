<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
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
        throw new Exception('Email dan password wajib diisi');
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Format email tidak valid');
    }
    
    $db = new Database();
    $pdo = $db->connect();
    
    $stmt = $pdo->prepare('SELECT user_id, email, password, role, name, address, balance FROM "user" WHERE email = ?');
    $stmt->execute([$email]);
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$user) {
        throw new Exception('Email atau password salah');
    }
    
    if (!password_verify($password, $user['password'])) {
        throw new Exception('Email atau password salah');
    }

    if ($user['role'] === 'ADMIN') {
        throw new Exception('Akses ditolak. Hanya buyer dan seller yang dapat login melalui halaman ini');
    }
    
    $_SESSION['user_id'] = $user['user_id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['name'] = $user['name'];
    $_SESSION['address'] = $user['address'];
    
    if ($user['role'] === 'SELLER') {
        $stmtStore = $pdo->prepare('SELECT store_id FROM store WHERE user_id = ? LIMIT 1');
        $stmtStore->execute([$user['user_id']]);
        $store = $stmtStore->fetch(PDO::FETCH_ASSOC);

        if ($store) {
            $_SESSION['store_id'] = $store['store_id'];
        }
    }

    session_write_close();
    
    // SESUAIKAN REDIRECT PATH
    $redirectPath = $user['role'] === 'SELLER' 
        ? '/seller/dashboard'    // SELLER KE DASHBOARD
        : '/explore';

    echo json_encode([
        'success' => true,
        'message' => 'Login successful',
        'user' => [
            'user_id' => $user['user_id'],
            'email' => $user['email'],
            'role' => $user['role'],
            'name' => $user['name'],
            'address' => $user['address'],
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