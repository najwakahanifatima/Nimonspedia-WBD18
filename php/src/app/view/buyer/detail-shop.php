<?php
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

$user = AuthMiddleware::getUser();
$authenticated = AuthMiddleware::isAuthenticated();
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Shop Detail</title>
    <link rel="stylesheet"  href="/public/css/global.css">
    <link rel="stylesheet" href="/public/css/components/product-card.css" />
    <link rel="stylesheet" href="/public/css/store.css" />
    <link rel="icon" href="/public/img/favicon.svg">
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>
    
    <div id="shop-page">
    <!-- SHOP HEADER -->
    <header class="shop-header">
        <div class="shop-header-left">
        <img alt="Logo Toko" class="shop-logo" />
        <div class="shop-info">
            <h1 class="shop-name"></h1>
            <p class="shop-location">Kota Bandung</p>
        </div>
        </div>

        <div class="shop-stats">
        <p>⭐ 5.0 <span>Rating & Ulasan</span></p>
        <p>⏱ ± 3 jam <span>Pesanan diproses</span></p>
        </div>
    </header>

    <nav class="shop-tabs">
        <button class="tab active" data-tab="beranda">Beranda</button>
        <!-- <button class="tab" data-tab="produk">Produk</button> -->
    </nav>
    <!-- Product cards -->
    <section class="shop-section">
        <h2>Sesuai incaran kamu di toko ini</h2>
        <div id="product-list" class="product-grid">
        </div>
    </section>
    </div>
     <script>
        // Expose PHP session state to JS
        window.isAuthFlag = <?= $authenticated ? 'true' : 'false' ?>;
        window.user = <?= json_encode($user) ?>;
    </script>
    <script type="module" src="/public/javascript/detail-shop.js"></script>
</body>
</html>
