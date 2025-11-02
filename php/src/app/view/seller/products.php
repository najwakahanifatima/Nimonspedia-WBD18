<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kelola Produk - Seller Center</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/seller/products.css">
    <script src="/public/javascript/checkAuth.js"></script>
    <link rel="stylesheet" href="/public/css/global.css">
</head>
<body>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
    <div class="main-content">
        <!-- Header Section -->
        <div class="header-section">
            <div class="header-title">
                <h1>Kelola produk</h1>
            </div>
            <div class="header-actions">
                <a href="/seller/products/add" class="btn-primary">Tambah produk</a>
            </div>
        </div>

        <!-- Filter & Search Section -->
        <div class="filter-section">
            <div class="filter-row">
                <div class="search-box">
                    <input type="text" id="searchInput" placeholder="Nama produk, ID, atau SKU" class="search-input">
                    <svg class="search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M7 1C10.866 1 14 4.134 14 8C14 11.866 10.866 15 7 15C3.134 15 0 11.866 0 8C0 4.134 3.134 1 7 1M14.5 14.5L11.5 11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </div>
                
                <!-- Category Select -->
                <div class="category-filter-wrapper">
                    <div class="category-dropdown" id="categoryDropdown">
                        <button type="button" class="category-dropdown-btn" id="categoryDropdownBtn">
                            <span id="categorySelectedText">Kategori</span>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </button>
                        <div class="category-dropdown-content" id="categoryDropdownContent">
                            <div class="category-search">
                                <input type="text" id="categorySearchInput" placeholder="Cari kategori..." class="category-search-input">
                            </div>
                            <div class="category-options" id="categoryOptions">
                                <!-- Categories will be loaded here -->
                            </div>
                            <div class="category-actions">
                                <button type="button" class="category-clear-btn" id="categoryClearBtn">Clear All</button>
                                <button type="button" class="category-apply-btn" id="categoryApplyBtn">Apply</button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <button id="stockEmptyFilter" class="btn-secondary">Stok Habis</button>
                
                <div class="sort-actions">
                    <select id="sortBy" class="filter-select">
                        <option value="updated_desc">Diperbarui (terbaru)</option>
                        <option value="updated_asc">Diperbarui (terlama)</option>
                        <option value="sold_desc">Produk terjual (tertinggi)</option>
                        <option value="sold_asc">Produk terjual (terendah)</option>
                        <option value="price_desc">Harga (tertinggi)</option>
                        <option value="price_asc">Harga (terendah)</option>
                    </select>
                </div>
            </div>

            <!-- Status Tabs with Counters -->
            <div class="status-tabs">
                <button class="tab-item active" data-status="">
                    Semua
                    <span class="tab-count" id="count-all">0</span>
                </button>
                <button class="tab-item" data-status="active">
                    Aktif
                    <span class="tab-count" id="count-active">0</span>
                </button>
                <button class="tab-item" data-status="deleted">
                    Dihapus
                    <span class="tab-count" id="count-deleted">0</span>
                </button>
            </div>
        </div>

        <div class="table-section">
            <div id="loading" class="loading-state">
                <p>Loading produk...</p>
            </div>

            <div id="emptyState" class="empty-state" style="display: none;">
                <h3>Belum ada produk</h3>
                <p>Mulai dengan menambahkan produk pertama Anda</p>
                <a href="/seller/products/add" class="btn-primary">Tambah Produk Pertama</a>
            </div>

            <div class="table-wrapper" id="tableWrapper" style="display: none;">
                <table class="products-table">
                    <thead>
                        <tr>
                            <th class="col-product">Produk</th>
                            <th class="col-stock">Stok</th>
                            <th class="col-price">Harga jual</th>
                            <th class="col-actions">Tindakan</th>
                        </tr>
                    </thead>
                    <tbody id="productsBody">
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Pagination Section -->
        <div class="pagination-section" id="paginationSection" style="display: none;">
            <div class="pagination-info">
                <span>Total rows: <span id="totalRows">1</span></span>
            </div>
            <div class="pagination-controls">
                <button id="prevBtn" class="pagination-btn">‹</button>
                <span id="pageNumbers" class="page-numbers"></span>
                <button id="nextBtn" class="pagination-btn">›</button>
                <select id="limitSelect" class="limit-select">
                    <option value="8">8/Page</option>
                    <option value="4">4/Page</option>
                    <option value="12">12/Page</option>
                    <option value="20">20/Page</option>
                </select>
            </div>
        </div>
    </div>

    <script src="/public/javascript/seller/products.js"></script>
</body>
</html>