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
    <link rel="stylesheet" href="/public/css/components/shop-skeleton.css" />
    <link rel="stylesheet" href="/public/css/explore.css" />
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <!-- Skeleton Loading -->
    <div id="shop-skeleton">
        <div class="skeleton-header">
            <div class="skeleton-header-left">
            <div class="skeleton skeleton-logo"></div>
            <div class="skeleton-info">
                <div class="skeleton skeleton-name"></div>
                <div class="skeleton skeleton-location"></div>
            </div>
            </div>
            <div class="skeleton-stats">
            <div class="skeleton skeleton-line w-40"></div>
            <div class="skeleton skeleton-line w-60"></div>
            </div>
        </div>

        <div class="skeleton-section">
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton-grid">
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
            </div>
        </div>
    </div>

    <div id="shop-page">
        <!-- SHOP HEADER -->
        <header class="shop-header">
            <div class="shop-header-left">
            <img alt="Logo Toko" class="shop-logo" alt="Foto Produk"/>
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

        <div id="pagination" class="pagination-bar"></div>
    </div>
     <script>
        // Expose PHP session state to JS
        window.isAuthFlag = <?= $authenticated ? 'true' : 'false' ?>;
        window.user = <?= json_encode($user) ?>;
    </script>
    <script type="module" src="/public/javascript/detail-shop.js"></script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>
