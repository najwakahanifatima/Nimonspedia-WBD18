<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
require_once __DIR__ . '/../model/database.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Not authenticated']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Invalid request']);
    exit;
}

$user_id = $_SESSION['user_id'];
$oldPassword = isset($_POST['oldPassword']) ? $_POST['oldPassword'] : '';
$newPassword = isset($_POST['newPassword']) ? $_POST['newPassword'] : '';

if (!$oldPassword || !$newPassword) {
    echo json_encode(['success' => false, 'message' => 'Semua field wajib diisi!']);
    exit;
}

// Ambil password lama dari database
$db = new Database();
$pdo = $db->connect();
$stmt = $pdo->prepare('SELECT password FROM "user" WHERE user_id = ?');
$stmt->execute([$user_id]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$row) {
    echo json_encode(['success' => false, 'message' => 'User tidak ditemukan!']);
    exit;
}

// Verifikasi password lama
if (!password_verify($oldPassword, $row['password'])) {
    echo json_encode(['success' => false, 'message' => 'Password lama salah!']);
    exit;
}

// Hash password baru
$newPasswordHash = password_hash($newPassword, PASSWORD_DEFAULT);

// Simpan password baru
$stmt2 = $pdo->prepare('UPDATE "user" SET password = ?, updated_at = NOW() WHERE user_id = ?');
$stmt2->execute([$newPasswordHash, $user_id]);

// Proses logout
$_SESSION = [];
session_unset();
session_destroy();
foreach ($_COOKIE as $key => $value) {
    setcookie($key, '', time() - 3600, '/');
}

echo json_encode(['success' => true, 'message' => 'Password berhasil diubah. Silakan login kembali.']);
exit;
