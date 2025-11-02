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
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/components/modal.css">
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <div class="container" id="app"></div>
    <div id="overlay" class="topup-popup-overlay"></div>
    <!-- Load JS -->
    <script src="/public/javascript/checkAuth.js"></script>
    <script type="module" src="/public/javascript/checkout.js"></script>
    <script src="/public/javascript/alert.js"></script>

    <script type="module">
    import { renderCheckout } from '/public/javascript/checkout.js';

    checkAuth({
        requireAuth: true,
        allowedRoles: ['BUYER'],
        redirectIfNotAuth: '/explore',
        onSuccess: function() {
            const selectedItems = JSON.parse(sessionStorage.getItem('checkout_selected_items') || '[]');
            
            const xhr = new XMLHttpRequest();
            xhr.open('POST', '/app/controller/buyer/Get_checkout_items.php', true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            
            xhr.onload = function() {
                if (xhr.status === 200) {
                    try {
                        const data = JSON.parse(xhr.responseText);
                        window.user = <?= json_encode($user) ?>;
                        window.userData = data.userData;
                        renderCheckout(data.infos);
                    } catch (err) {
                        console.error(err);
                        showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
                    }
                } else {
                    showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
                }
            };
            
            xhr.onerror = function() {
                showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
            };
            
            xhr.send(JSON.stringify({ items: selectedItems }));
        }
    });
</script>
    <script src="/public/javascript/alert.js"></script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>
