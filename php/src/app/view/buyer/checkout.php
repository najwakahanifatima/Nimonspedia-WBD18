<?php
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

$user = AuthMiddleware::getUser();
$authenticated = AuthMiddleware::isAuthenticated();
?>

<!DOCTYPE html>
<html lang="id">
<link rel="stylesheet" href="/public/css/alert.css">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Checkout</title>
    <link rel="stylesheet" href="/public/css/checkout.css">
    <link rel="stylesheet" href="/public/css/global.css">
    <link rel="icon" href="/public/img/favicon.svg">
</head>
<body>
    <div class="container" id="app"></div>

    <!-- Load JS -->
    <script src="/public/javascript/checkAuth.js"></script>
    <script type="module" src="/public/javascript/checkout.js"></script>
    <script type="module">
        import { renderCheckout } from '/public/javascript/checkout.js';

        window.user = <?= json_encode($user) ?>;

        checkAuth({
            requireAuth: true,
            allowedRoles: ['BUYER'],
            redirectIfNotAuth: '/explore',
            onSuccess: function() {
                // Render stlh checked
                fetch('/app/controller/buyer/Get_checkout_items.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ items: selectedItems })
                })
                .then(res => res.json())
                .then(data => {
                    window.userData = data.userData;
                    renderCheckout(data.infos);
                })
                .catch(err => {
                    console.error(err);
                    showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
                });
            }
        });
    </script>
    <script src="/public/javascript/alert.js"></script>
</body>
</html>
