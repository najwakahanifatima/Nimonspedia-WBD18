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