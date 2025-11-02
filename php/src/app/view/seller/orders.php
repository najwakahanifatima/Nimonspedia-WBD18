<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kelola Pesanan - Seller</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/seller/orders.css">
    <script src="/public/javascript/checkAuth.js"></script>
    <link rel="stylesheet" href="/public/css/components/modal.css">
    <link rel="stylesheet" href="/public/css/global.css">
</head>
<body>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <h1>Kelola Pesanan</h1>
            <input type="text" id="searchInput" class="search-bar" placeholder="Cari Order ID atau nama buyer...">
        </div>

        <!-- Unified Orders Section -->
        <div class="orders-section">
            <!-- Filter Section -->
            <div class="filter-section">
                <div class="filter-row">
                    <div class="filter-left">
                        <!-- Status Tabs -->
                        <div class="status-tabs">
                            <button class="tab active" onclick="filterByStatus('')">Semua</button>
                            <button class="tab" onclick="filterByStatus('waiting_approval')">Menunggu Persetujuan</button>
                            <button class="tab" onclick="filterByStatus('approved')">Disetujui</button>
                            <button class="tab" onclick="filterByStatus('on_delivery')">Dikirim</button>
                            <button class="tab" onclick="filterByStatus('received')">Diterima</button>
                            <button class="tab" onclick="filterByStatus('rejected')">Ditolak</button>
                        </div>
                    </div>
                    <div class="filter-right">
                        <!-- Sort Controls -->
                        <div class="sort-container">
                            <label for="sortSelect">Urutkan menurut:</label>
                            <select id="sortSelect" class="filter-select" onchange="handleSort()">
                                <option value="created_at_desc">Waktu Pembuatan (terbaru)</option>
                                <option value="created_at_asc">Waktu Pembuatan (terlama)</option>
                                <option value="delivery_date_asc">Tanggal Kirim (terlama)</option>
                                <option value="delivery_date_desc">Tanggal Kirim (terbaru)</option>
                                <option value="paid_at_asc">Waktu Dibayar (terlama)</option>
                                <option value="paid_at_desc">Waktu Dibayar (terbaru)</option>
                                <option value="total_price_asc">Total Harga (terendah)</option>
                                <option value="total_price_desc">Total Harga (tertinggi)</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Table Container -->
            <div class="table-container">
                <div id="loading" class="loading">
                    <p>Memuat pesanan...</p>
                </div>

                <table id="ordersTable" style="display: none;">
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Tanggal</th>
                            <th>Nama Buyer</th>
                            <th>Daftar Produk</th>
                            <th>Total Harga</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody id="ordersBody">
                    </tbody>
                </table>

                <div id="emptyState" class="empty-state" style="display: none;">
                    <p>Daftar ini kosong</p>
                </div>
            </div>
        </div>

        <!-- Pagination Section -->
        <div class="pagination-section" id="paginationSection" style="display: none;">
            <div class="pagination-info">
                <span>Total rows: <span id="totalRows">0</span></span>
            </div>
            <div class="pagination-controls">
                <button id="prevBtn" class="pagination-nav">‹</button>
                <span id="pageNumbers" class="page-numbers"></span>
                <button id="nextBtn" class="pagination-nav">›</button>
                <select id="limitSelect" class="limit-select">
                    <option value="10">10/Page</option>
                    <option value="5">5/Page</option>
                    <option value="15">15/Page</option>
                    <option value="25">25/Page</option>
                </select>
            </div>
        </div>
    </div>

    <!-- Detail Modal -->
    <div id="detailModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Detail Pesanan</h2>
                <button class="close-btn" onclick="closeModal('detailModal')">&times;</button>
            </div>
            <div class="modal-body">
                <div class="detail-section">
                    <h3>Informasi Pembeli</h3>
                    <p><strong>Nama:</strong> <span id="buyerName"></span></p>
                    <p><strong>Email:</strong> <span id="buyerEmail"></span></p>
                    <p><strong>Telepon:</strong> <span id="buyerPhone"></span></p>
                </div>

                <div class="detail-section">
                    <h3>Alamat Pengiriman</h3>
                    <p><span id="buyerAddress"></span></p>
                </div>

                <div class="detail-section">
                    <h3>Produk</h3>
                    <table class="products-table">
                        <thead>
                            <tr>
                                <th>Nama Produk</th>
                                <th>Jumlah</th>
                                <th>Harga</th>
                                <th>Subtotal</th>
                            </tr>
                        </thead>
                        <tbody id="productsBody">
                        </tbody>
                    </table>
                </div>

                <div class="detail-section">
                    <h3>Ringkasan Pembayaran</h3>
                    <p><strong>Total Harga:</strong> <span id="totalPrice"></span></p>
                    <p><strong>Status Pembayaran:</strong> <span id="paymentStatus"></span></p>
                </div>

                <div class="detail-section">
                    <h3>Riwayat Status</h3>
                    <div id="statusHistory"></div>
                </div>
            </div>
        </div>
    </div>

    <!-- Reject Modal -->
    <div id="rejectModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Tolak Pesanan</h2>
                <button class="close-btn" onclick="closeModal('rejectModal')">&times;</button>
            </div>
            <div class="modal-body">
                <p>Masukkan alasan penolakan:</p>
                <textarea id="rejectReason" placeholder="Alasan penolakan..." style="width: 100%; height: 100px; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;"></textarea>
                <div class="modal-actions">
                    <button class="btn btn-danger" onclick="confirmReject()">Tolak Pesanan</button>
                    <button class="btn btn-secondary" onclick="closeModal('rejectModal')">Batal</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Ship Modal -->
    <div id="shipModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Kirim Barang</h2>
                <button class="close-btn" onclick="closeModal('shipModal')">&times;</button>
            </div>
            <div class="modal-body">
                <p>Masukkan estimasi waktu pengiriman:</p>
                <input type="date" id="deliveryDate" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;">
                <div class="modal-actions">
                    <button class="btn btn-warning" onclick="confirmShip()">Kirim Barang</button>
                    <button class="btn btn-secondary" onclick="closeModal('shipModal')">Batal</button>
                </div>
            </div>
        </div>
    </div>

    <script src="/public/javascript/seller/orders.js"></script>
</body>
</html>