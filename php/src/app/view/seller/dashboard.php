<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - Seller</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f5f5; }
        .navbar { background: #333; color: white; padding: 1rem; display: flex; justify-content: space-between; align-items: center; }
        .navbar a { color: white; text-decoration: none; margin: 0 1rem; }
        .container { max-width: 1200px; margin: 2rem auto; padding: 0 1rem; }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
        .stat-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .stat-card h3 { margin: 0 0 0.5rem 0; color: #666; font-size: 0.9rem; }
        .stat-card .value { font-size: 2rem; font-weight: bold; color: #333; }
        .actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
        .action-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); text-align: center; }
        .btn { display: inline-block; padding: 0.75rem 1.5rem; background: #007bff; color: white; text-decoration: none; border-radius: 4px; margin-top: 1rem; }
        .btn:hover { background: #0056b3; }
        .store-info { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 2rem; }
        .loading { text-align: center; padding: 2rem; }
    </style>
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <nav class="navbar">
        <div>
            <a href="/seller/dashboard"><strong>🏪 Nimonspedia Seller</strong></a>
            <a href="/seller/dashboard">Dashboard</a>
            <a href="/seller/products">Produk</a>
            <a href="/seller/orders">Orders</a>
            <a href="/seller/store">Store</a>
        </div>
        <div>
            <span id="storeBalance">Balance: Loading...</span>
            <a href="/public/guest.php" onclick="logout()">Logout</a>
        </div>
    </nav>

    <div class="container">
        <div id="loading" class="loading">
            <p>Loading dashboard...</p>
        </div>

        <div id="content" style="display: none;">
            <div class="store-info">
                <h2 id="storeName">Loading...</h2>
                <p id="storeDescription">Loading...</p>
                <p><strong>Owner:</strong> <span id="ownerName">Loading...</span></p>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Total Produk</h3>
                    <div class="value" id="totalProducts">-</div>
                </div>
                <div class="stat-card">
                    <h3>Pending Orders</h3>
                    <div class="value" id="pendingOrders">-</div>
                </div>
                <div class="stat-card">
                    <h3>Stok Menipis</h3>
                    <div class="value" id="lowStock">-</div>
                </div>
                <div class="stat-card">
                    <h3>Total Pendapatan</h3>
                    <div class="value" id="totalRevenue">-</div>
                </div>
            </div>

            <div class="actions">
                <div class="action-card">
                    <h3>Kelola Produk</h3>
                    <p>Tambah, edit, atau hapus produk di toko Anda</p>
                    <a href="/seller/products" class="btn">Kelola Produk</a>
                </div>
                <div class="action-card">
                    <h3>Lihat Orders</h3>
                    <p>Kelola pesanan yang masuk</p>
                    <a href="/seller/orders" class="btn">Lihat Orders</a>
                </div>
                <div class="action-card">
                    <h3>Tambah Produk</h3>
                    <p>Tambahkan produk baru ke toko</p>
                    <a href="/seller/products/add" class="btn">Tambah Produk</a>
                </div>
            </div>
        </div>
    </div>

    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                loadDashboard();
            }
        });

        function loadDashboard() {
            // Load store info
            fetch('/api/seller/store')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    document.getElementById('storeName').textContent = data.data.store_name;
                    document.getElementById('storeDescription').textContent = data.data.store_description;
                    document.getElementById('ownerName').textContent = data.data.owner_name;
                }
            });

            // Load dashboard stats
            fetch('/api/seller/store?action=dashboard')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    document.getElementById('totalProducts').textContent = data.data.total_products;
                    document.getElementById('pendingOrders').textContent = data.data.pending_orders;
                    document.getElementById('lowStock').textContent = data.data.low_stock_products;
                    document.getElementById('totalRevenue').textContent = 'Rp ' + new Intl.NumberFormat('id-ID').format(data.data.total_revenue);
                    document.getElementById('storeBalance').textContent = 'Balance: Rp ' + new Intl.NumberFormat('id-ID').format(data.data.current_balance);
                }
                
                document.getElementById('loading').style.display = 'none';
                document.getElementById('content').style.display = 'block';
            })
            .catch(error => {
                console.error('Error:', error);
                document.getElementById('loading').innerHTML = '<p>Error loading dashboard</p>';
            });
        }

        function logout() {
            // Simple logout - clear session and redirect
            fetch('/app/controller/logout.php', { method: 'POST' })
            .finally(() => {
                window.location.href = '/public/guest.php';
            });
        }
    </script>
</body>
</html>