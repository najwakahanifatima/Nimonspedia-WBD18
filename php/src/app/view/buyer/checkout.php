<?php
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

$user = AuthMiddleware::getUser();
$authenticated = AuthMiddleware::isAuthenticated();
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Checkout</title>
    <link rel="stylesheet" href="/public/css/checkout.css">
    <link rel="stylesheet" href="/public/css/global.css">
</head>
<body>
    <div class="container" id="app"></div>

    <!-- Load JS -->
    <script src="/public/javascript/checkAuth.js"></script>
<script type="module" src="/public/javascript/checkout.js"></script>
</body>
</html>
