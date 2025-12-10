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
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <main class="product-page">

        <!--  Skeleton Loading Template -->
        <div id="product-detail-skeleton" class="product-skeleton">
        <div class="skeleton-left">
            <div class="skeleton skeleton-img"></div>
        </div>

        <div class="skeleton-middle">
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-price"></div>
            <div class="skeleton skeleton-tab"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text w-80"></div>
            <div class="skeleton skeleton-text w-60"></div>

            <div class="skeleton skeleton-seller">
            <div class="skeleton-circle"></div>
            <div class="skeleton skeleton-text w-50"></div>
            </div>
        </div>

        <div class="skeleton-right">
            <div class="skeleton skeleton-box"></div>
            <div class="skeleton skeleton-btn"></div>
        </div>
        </div>

        <!-- Product Detail -->
        <section class="product-detail">
            <!-- Left Column: Product Gallery -->
            <div class="product-gallery">
                <div class="image-wrapper">
                    <img id="product-image" alt="Gambar Produk"/>
                </div>
            </div>

            <!-- Middle Column: Product Info -->
            <div class="product-info">
            <h1 id="product-title"></h1>       
            <h2 id="product-price" class="price"></h2>

                <div class="tabs">
                    <button class="tab active" data-tab="detail">Detail Produk</button>
                    <button class="tab" data-tab="info">Info Penting</button>
                </div>

                <div class="tab-content">
                    <!-- Detail Produk Tab -->
                    <div id="detail-tab" class="tab-pane active">
                    <div class="product-details">
                        <p><strong>Kondisi:</strong> Baru</p>
                        <p><strong>Min. Pemesanan:</strong> 1 Buah</p>
                        <p><strong>Kategori: </strong><span id="product-category"></span></p>
                    </div>

                    <div class="product-description">
                        <p id="product-description"></p>
                    </div>
                    </div>

                    <!-- Info Penting Tab -->
                    <div id="info-tab" class="tab-pane">
                    <div class="important-info">
                        <div class="info-section">
                        <h4>⚠️ Perhatian</h4>
                        <ul>
                            <li>Pastikan alamat pengiriman sudah benar sebelum checkout</li>
                            <li>Barang yang sudah dibeli tidak dapat dikembalikan kecuali ada cacat produksi</li>
                            <li>Komplain harus disertai dengan foto/video unboxing</li>
                        </ul>
                        </div>

                        <div class="info-section">
                        <h4>📦 Pengiriman</h4>
                        <ul>
                            <li>Pesanan diproses maksimal 1x24 jam setelah pembayaran</li>
                            <li>Pengiriman dilakukan setiap hari Senin - Sabtu</li>
                            <li>Untuk pengiriman same day/instant, mohon hubungi penjual terlebih dahulu</li>
                        </ul>
                        </div>

                        <div class="info-section">
                        <h4>🛡️ Garansi & Pengembalian</h4>
                        <ul>
                            <li>Garansi 100% produk original</li>
                            <li>Pengembalian barang harus dalam kondisi dan kemasan asli</li>
                            <li>Proses pengembalian maksimal 7 hari setelah barang diterima</li>
                        </ul>
                        </div>

                        <div class="info-section">
                        <h4>💳 Pembayaran</h4>
                        <ul>
                            <li>Pembayaran dapat dilakukan melalui berbagai metode yang tersedia</li>
                            <li>Pastikan melakukan pembayaran sesuai nominal yang tertera</li>
                            <li>Pembayaran yang kurang akan otomatis dibatalkan sistem</li>
                        </ul>
                        </div>
                    </div>
                    </div>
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

                <div class="shipping-info">
                    <h3>Pengiriman</h3>
                    <p>📍 Dikirim dari <strong>Kota Bandung</strong></p>
                    <p>🚚 <strong>Ongkir mulai Rp9.500</strong></p>
                    <p class="shipping-estimate">Reguler • Estimasi tiba besok - 3 hari kedepan</p>
                </div>
            </div>

            <!-- Right Column: Purchase Actions -->
            <div class="purchase-box">
                <h3>Harga Terbaik</h3>
                
                <div class="quantity-section">
                    <label for="quantity" class="label-qty"> <h4>Atur jumlah</h4> </label>
                    <div class="quantity-control">
                    <button id="decrease">-</button>
                    <input type="number" id="quantity" value="1" min="1" />
                    <button id="increase">+</button>
                    <span class="stock-info">Stok Sisa: <strong id="product-stock"></strong></span>
                    </div>
                </div>

                <div class="subtotal">
                    <span>Subtotal</span>
                    <span class="subtotal-price" id="subtotal"></span>
                </div>

                <button class="btn btn-cart" id="btn-add-cart">+ Keranjang</button>
                <button class="btn btn-chat" id="btn-chat">Chat Toko tentang Produk</button>
                <button class="btn btn-auction" id="btn-auction" style="display: none;">Pergi ke Lelang</button>
            </div>
        </section>
  </main>

    <script>
        // Expose PHP session state to JS
        window.isAuthFlag = <?= $authenticated ? 'true' : 'false' ?>;
        window.user = <?= json_encode($user) ?>;
    </script>
    <script type="module" src="/public/javascript/detail-product.js"></script>
    <script src="/public/javascript/alert.js"></script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>