<?php
session_start();
require_once __DIR__ . '/../../model/database.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id']) || !isset($_SESSION['role'])) {
    echo json_encode(['success' => false, 'message' => 'Not authenticated']);
    exit;
}

$user_id = $_SESSION['user_id'];
$role = $_SESSION['role'];

$db = new Database();
$pdo = $db->connect();


if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Topup balance hanya untuk Buyer
    if ($role !== 'BUYER') {
        echo json_encode(['success' => false, 'message' => 'Top-up hanya untuk buyer']);
        exit;
    }
    $amount = intval($_POST['amount'] ?? 0);
    if ($amount < 1) {
        echo json_encode(['success' => false, 'message' => 'Nominal top-up tidak valid']);
        exit;
    }
    // Update balance
    $stmt = $pdo->prepare('UPDATE "user" SET balance = balance + ? WHERE user_id = ?');
    $stmt->execute([$amount, $user_id]);
    // Ambil balance terbaru
    $stmt2 = $pdo->prepare('SELECT balance FROM "user" WHERE user_id = ?');
    $stmt2->execute([$user_id]);
    $balance = $stmt2->fetchColumn();
    echo json_encode(['success' => true, 'balance' => (int)$balance, 'message' => 'Top-up berhasil']);
    exit;
}

if ($role === 'BUYER') {
    $stmt = $pdo->prepare('SELECT balance FROM "user" WHERE user_id = ?');
    $stmt->execute([$user_id]);
    $balance = $stmt->fetchColumn();
    echo json_encode(['success' => true, 'role' => 'BUYER', 'balance' => (int)$balance]);
    exit;
} elseif ($role === 'SELLER') {
    $stmt = $pdo->prepare('SELECT balance FROM "store" WHERE user_id = ?');
    $stmt->execute([$user_id]);
    $balance = $stmt->fetchColumn();
    echo json_encode(['success' => true, 'role' => 'SELLER', 'balance' => (int)$balance]);
    exit;
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid role']);
    exit;
}
?>