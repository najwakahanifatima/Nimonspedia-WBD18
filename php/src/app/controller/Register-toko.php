<?php
session_start();
require_once __DIR__.'/../model/database.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

try {
    // Ambil data user
    $name = trim($_POST['name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $role = trim($_POST['role'] ?? '');
    $address = trim($_POST['address'] ?? '');

    // Ambil data toko
    $storeName = trim($_POST['nama_toko'] ?? '');
    $storeDesc = trim($_POST['deskripsi_toko'] ?? '');
    $logoPath = null;

    if (empty($name) || empty($email) || empty($password) || empty($role) || empty($address) || empty($storeName)) {
        throw new Exception('All fields are required');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Invalid email format');
    }
    if (strlen($password) < 8) {
        throw new Exception('Password must be at least 8 characters');
    }
    if (!in_array($role, ['SELLER'])) {
        throw new Exception('Role must be SELLER');
    }

    $db = new Database();
    $pdo = $db->connect();

    // Cek apakah user sudah ada
    $stmtUser = $pdo->prepare('SELECT * FROM "user" WHERE email = ?');
    $stmtUser->execute([$email]);
    $user = $stmtUser->fetch();

    // Cek apakah toko sudah ada
    $stmtStore = $pdo->prepare('SELECT * FROM "store" WHERE store_name = ?');
    $stmtStore->execute([$storeName]);
    $store = $stmtStore->fetch();

    if ($user) {
        throw new Exception('User and store already exist');
    }

    if ($store) {
        throw new Exception('Store name already registered');
    }

    // Handle upload logo
    if (isset($_FILES['logo_toko']) && $_FILES['logo_toko']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = __DIR__ . '/../../public/uploads/store_logo/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        $ext = pathinfo($_FILES['logo_toko']['name'], PATHINFO_EXTENSION);
        $logoFileName = 'store_' . $name . '_' . $storeName . '_' . '.' . $ext;
        $logoPathRel = '/public/uploads/store_logo/' . $logoFileName;
        $logoPathFull = $uploadDir . $logoFileName;
        move_uploaded_file($_FILES['logo_toko']['tmp_name'], $logoPathFull);
        $logoPath = $logoPathRel;
    }

    // Jika user belum ada, insert user dulu
    if (!$user) {
        // Cek apakah email sudah dipakai
        $stmtCheckEmail = $pdo->prepare('SELECT user_id FROM "user" WHERE email = ?');
        $stmtCheckEmail->execute([$email]);
        if ($stmtCheckEmail->fetch()) {
            throw new Exception('Email already registered');
        }

        $hashedPassword = password_hash($password, PASSWORD_BCRYPT);

        $sqlUser = 'INSERT INTO "user" (email, password, role, name, address, balance, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, 0, NOW(), NOW())
                    RETURNING user_id, email, role, name';
        $stmtInsertUser = $pdo->prepare($sqlUser);
        $stmtInsertUser->execute([
            $email,
            $hashedPassword,
            $role,
            $name,
            $address
        ]);
        $user = $stmtInsertUser->fetch();
        if (!$user) {
            throw new Exception('Failed to register user');
        }
    } else {
        // Jika user sudah ada, cek kredensial
        if ($user['role'] !== 'SELLER') {
            throw new Exception('User is not a seller');
        }
        if ($user['name'] !== $name || $user['address'] !== $address) {
            throw new Exception('User credentials do not match');
        }
        if (!password_verify($password, $user['password'])) {
            throw new Exception('Incorrect password');
        }
    }

    // Insert toko
    $sqlStore = 'INSERT INTO "store" (user_id, store_name, store_description, store_logo_path, balance, created_at, updated_at)
                 VALUES (?, ?, ?, ?, 0, NOW(), NOW())';
    $stmtInsertStore = $pdo->prepare($sqlStore);
    $stmtInsertStore->execute([
        $user['user_id'],
        $storeName,
        $storeDesc,
        $logoPath
    ]);

    $_SESSION['user_id'] = $user['user_id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['name'] = $user['name'];

    echo json_encode([
        'success' => true,
        'message' => 'Store registration successful',
        'user_id' => $user['user_id'],
        'redirect' => '/seller/dashboard' #CHANGE bisa jdi perlu confirm
    ]);
    exit;

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
?>