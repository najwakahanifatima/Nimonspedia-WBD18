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
    <title>Shopping Cart</title>
    <link rel="stylesheet" href="/public/css/global.css">
    <link rel="stylesheet" href="/public/css/cart.css">
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/components/modal.css">
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <div id="cart-page">
    <h2>Keranjang</h2>

    <main class="cart-container">
        <section class="cart-left">
        <div class="cart-header">
            <label for="select-all">
                <input type="checkbox" id="select-all"> Pilih Semua (<span id="cart-badge-count">0</span>)
            </label>
            <button id="delete-selected" class="link-btn" disabled>Hapus</button>
        </div>

        <div id="cart-list" class="cart-list"></div>

        <template id="empty-template">
            <div class="empty-state">
            <p>Keranjangmu masih kosong 😢</p>
            <button id="start-shopping">Mulai Belanja</button>
            </div>
        </template>
        </section>

        <aside class="cart-right">
        <div class="cart-summary">
            <h3>Ringkasan Belanja</h3>
            <div class="summary-line">
            <span>Total</span>
            <span id="grand-total">Rp0</span>
            </div>
            <div class="promo-info">
            <p>📱 Verifikasi nomor HP, biar bisa pake promo!</p>
            </div>
            <button id="checkout-btn" disabled>Beli (0)</button>
        </div>
        </aside>
    </main>

    <div id="loading-overlay" class="loading-overlay hidden">
        <div class="spinner"></div>
    </div>
    </div>

    <script src="/public/javascript/checkAuth.js"></script>
    <script type="module" src="/public/javascript/cart.js"></script>
    <script src="/public/javascript/alert.js"></script>

    <script type="module">
        import { loadCart } from "/public/javascript/cart.js";
        
        window.user = <?= json_encode($user) ?>;
        console.log(window.user);
        checkAuth({
            requireAuth: true,
            allowedRoles: ['BUYER'],
            redirectIfNotAuth: '/explore',
            onSuccess: function(data) {
                loadCart();
            }
        });

    </script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>
