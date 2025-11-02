<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - Seller</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/components/analytics-card.css">
    <link rel="stylesheet" href="/public/css/seller/dashboard.css">
    <link rel="stylesheet" href="/public/css/global.css">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>

    <div class="container">
        <div id="loading" class="loading">
            <p>Loading dashboard...</p>
        </div>

        <div id="content" style="display: none;">
            <!-- Store Info with Logo -->
            <div class="store-info">
                <div class="store-header">
                    <div class="store-logo-container" id="storeLogoContainer">
                        <div class="store-logo-placeholder">
                            🏪
                        </div>
                    </div>
                    <div class="store-details">
                        <h2 class="store-name" id="storeName">Loading...</h2>
                        <p class="store-description" id="storeDescription">Loading...</p>
                        <p class="store-owner"><strong>Owner:</strong> <span id="ownerName">Loading...</span></p>
                    </div>
                </div>
            </div>

            <!-- Stats Cards -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">📦</div>
                    <div class="stat-content">
                        <h3>Total Produk</h3>
                        <div class="value" id="totalProducts">-</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">⏳</div>
                    <div class="stat-content">
                        <h3>Pending Orders</h3>
                        <div class="value" id="pendingOrders">-</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">⚠️</div>
                    <div class="stat-content">
                        <h3>Stok Menipis</h3>
                        <div class="value" id="lowStock">-</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">💰</div>
                    <div class="stat-content">
                        <h3>Total Pendapatan</h3>
                        <div class="value" id="totalRevenue">-</div>
                    </div>
                </div>
            </div>

            <?php include __DIR__ . '/../seller/components/analytics-card.php'; ?>

            <!-- Quick Actions -->
            <div class="actions">
                <div class="action-card">
                    <div class="action-icon">🛍️</div>
                    <h3>Kelola Produk</h3>
                    <p>Tambah, edit, atau hapus produk di toko Anda</p>
                    <a href="/seller/products" class="btn">Kelola Produk</a>
                </div>
                <div class="action-card">
                    <div class="action-icon">📦</div>
                    <h3>Lihat Orders</h3>
                    <p>Kelola pesanan yang masuk</p>
                    <a href="/seller/orders" class="btn">Lihat Orders</a>
                </div>
                <div class="action-card">
                    <div class="action-icon">➕</div>
                    <h3>Tambah Produk</h3>
                    <p>Tambahkan produk baru ke toko</p>
                    <a href="/seller/products/add" class="btn">Tambah Produk</a>
                </div>
            </div>
        </div>
    </div>

    <script src="/public/javascript/seller/dashboard.js"></script>
    <script type="module" src="/public/javascript/components/analytics-card.js"></script>
</body>
</html>