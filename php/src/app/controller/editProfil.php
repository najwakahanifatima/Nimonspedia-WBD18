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

$user_id = $_SESSION['user_id'];
$name = isset($_POST['name']) ? trim($_POST['name']) : '';
$address = isset($_POST['address']) ? trim($_POST['address']) : '';

if ($name || $address) {
    $db = new Database();
    $pdo = $db->connect();

    $fields = [];
    $params = [];

    if ($name) {
        $fields[] = 'name = ?';
        $params[] = $name;
        $_SESSION['name'] = $name; // Update session
    }
    if ($address) {
        $fields[] = 'address = ?';
        $params[] = $address;
        $_SESSION['address'] = $address; // Update session
    }
    $params[] = $user_id;

    $sql = 'UPDATE "user" SET ' . implode(', ', $fields) . ', updated_at = NOW() WHERE user_id = ?';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    echo json_encode(['success' => true, 'message' => 'Profil berhasil diperbarui.']);
    exit;
}

// Jika tidak ada perubahan, tetap sukses
echo json_encode(['success' => true, 'message' => 'Tidak ada perubahan.']);
exit;
?>