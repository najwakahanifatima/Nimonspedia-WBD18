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
    <title>Product Detail</title>
    <link rel="stylesheet" href="/public/css/global.css">
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/components/product-skeleton.css">
    <link rel="stylesheet" href="/public/css/detail-product.css" />
    <style>
        /* Simple styling for reviews */
        .review-section { margin-top: 3rem; padding: 20px; background: #fff; border-radius: 8px; }
        .review-card { border-bottom: 1px solid #eee; padding: 15px 0; }
        .review-header { display: flex; justify-content: space-between; margin-bottom: 5px; }
        .stars { color: #ffc107; }
        .review-imgs img { margin-right: 5px; border-radius: 4px; cursor: pointer; }
        .seller-reply { background: #f9f9f9; padding: 10px; border-left: 3px solid #ff9800; margin-top: 10px; font-size: 0.9em; }
    </style>
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <main class="product-page">
        <div id="product-detail-skeleton" class="product-skeleton">
            <div class="skeleton-left"><div class="skeleton skeleton-img"></div></div>
            <div class="skeleton-middle">
                <div class="skeleton skeleton-title"></div>
                <div class="skeleton skeleton-price"></div>
                <div class="skeleton skeleton-tab"></div>
                <div class="skeleton skeleton-text"></div>
            </div>
            <div class="skeleton-right"><div class="skeleton skeleton-box"></div></div>
        </div>

        <section class="product-detail hidden">
            <div class="product-gallery">
                <div class="image-wrapper"><img id="product-image" alt="Gambar Produk"/></div>
            </div>

            <div class="product-info">
                <h1 id="product-title"></h1>       
                <h2 id="product-price" class="price"></h2>

                <div class="tabs">
                    <button class="tab active" data-tab="detail">Detail Produk</button>
                    <button class="tab" data-tab="info">Info Penting</button>
                </div>

                <div class="tab-content">
                    <div id="detail-tab" class="tab-pane active">
                        <div class="product-details">
                            <p><strong>Kondisi:</strong> Baru</p>
                            <p><strong>Min. Pemesanan:</strong> 1 Buah</p>
                            <p><strong>Kategori: </strong><span id="product-category"></span></p>
                        </div>
                        <div class="product-description"><p id="product-description"></p></div>
                    </div>
                    <div id="info-tab" class="tab-pane"><p>Info penting content...</p></div>
                </div>

                <div class="seller-info">
                    <div class="seller-details">
                        <img alt="Seller" class="seller-logo" id="shop-logo" />
                        <div>
                            <h3 class="seller-name" id="shop-name"></h3>
                            <span id="shop-desc"></span>
                        </div>
                    </div>
                    <button class="see-shop-btn">Lihat Toko</button>
                </div>
            </div>

            <div class="purchase-box">
                <h3>Harga Terbaik</h3>
                <div class="quantity-section">
                    <div class="quantity-control">
                        <button id="decrease">-</button>
                        <input type="number" id="quantity" value="1" min="1" />
                        <button id="increase">+</button>
                        <span class="stock-info">Stok: <strong id="product-stock"></strong></span>
                    </div>
                </div>
                <div class="subtotal"><span>Subtotal</span> <span class="subtotal-price" id="subtotal"></span></div>
                <button class="btn btn-cart" id="btn-add-cart">+ Keranjang</button>
                <button class="btn btn-chat" id="btn-chat">Chat Toko</button>
                <button class="btn btn-auction" id="btn-auction" style="display: none;">Pergi ke Lelang</button>
            </div>
        </section>

        <section class="review-section">
            <h3>Ulasan Pembeli</h3>
            <div id="review-stats">Loading...</div>
            <div id="reviews-container"></div>
            <button id="load-more-reviews" style="display:none; margin-top:10px; width:100%; padding:10px; background:#eee; border:none; cursor:pointer;">Muat Lebih Banyak</button>
        </section>

    </main>

    <script>
        window.isAuthFlag = <?= $authenticated ? 'true' : 'false' ?>;
        window.user = <?= json_encode($user) ?>;
    </script>
    <script type="module" src="/public/javascript/detail-product.js"></script>
    <script src="/public/javascript/alert.js"></script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>