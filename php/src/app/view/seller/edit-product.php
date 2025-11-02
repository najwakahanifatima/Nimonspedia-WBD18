<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Produk</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/seller/edit-product.css">
    <link rel="stylesheet" href="/public/css/global.css">
    <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
    <div class="page-header">
        <div class="header-content">
            <div class="header-left">
                <button type="button" class="btn-back" onclick="goBack()" title="Kembali">
                    ←
                </button>
                <h1 class="page-title" id="pageTitle">Edit Produk</h1>
            </div>
            <div class="header-actions">
                <button type="submit" class="btn btn-primary" id="submitFormBtn" disabled>Perbarui</button>
            </div>
        </div>
    </div>

    <div class="main-container">
        <!-- Loading State -->
        <div id="loading" class="loading-state">
            <p>Memuat data produk...</p>
        </div>

        <!-- Error State -->
        <div id="error" class="error-state" style="display: none;">
            <p id="errorMessage"></p>
        </div>

        <!-- Sidebar Kiri -->
        <aside class="sidebar" id="sidebar" style="display: none;">
            <div class="sidebar-section">
                <div class="sidebar-title">
                    <span class="icon">💡</span>
                    <span>Saran</span>
                </div>
                <p class="sidebar-text">Lengkapi informasi produk untuk meningkatkan penjualan.</p>
            </div>

            <!-- Progress Section -->
            <div class="progress-section">
                <h3 class="progress-title">Progress Pengisian</h3>
                <div class="progress-list">
                    <div class="progress-item completed" data-section="informasi-dasar">
                        <div class="progress-indicator">
                            <span class="progress-number">1</span>
                        </div>
                        <div class="progress-info">
                            <p class="progress-label">Informasi dasar</p>
                            <p class="progress-status">Lengkap</p>
                        </div>
                    </div>
                    <div class="progress-item completed" data-section="detail-produk">
                        <div class="progress-indicator">
                            <span class="progress-number">2</span>
                        </div>
                        <div class="progress-info">
                            <p class="progress-label">Detail produk</p>
                            <p class="progress-status">Lengkap</p>
                        </div>
                    </div>
                    <div class="progress-item completed" data-section="info-penjualan">
                        <div class="progress-indicator">
                            <span class="progress-number">3</span>
                        </div>
                        <div class="progress-info">
                            <p class="progress-label">Info penjualan</p>
                            <p class="progress-status">Lengkap</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Preview Produk -->
            <div class="preview-section">
                <h3 class="preview-title">Pratinjau</h3>
                <div class="preview-card">
                    <a class="product-card-link" href="#">
                        <article class="product-card">
                            <div class="product-media">
                                <img src="" alt="Product Preview" class="product-image" id="previewImage" />
                                <span class="overlay-text"></span>
                            </div>
                            <span class="product-category" id="previewCategory">Kategori</span>
                            <div class="product-body">
                                <span class="product-title" id="previewName">Nama Produk</span>
                                <h3 class="product-price" id="previewPrice">Rp 0</h3>
                                <div class="product-meta">
                                    <span class="product-shop" id="previewStore">Nama Toko</span>
                                </div>
                            </div>
                        </article>
                    </a>
                </div>
            </div>
        </aside>

        <!-- Konten Utama -->
        <main class="content" id="editForm" style="display: none;">
            <form id="productForm">
                <!-- Section: Informasi Dasar -->
                <section id="informasi-dasar" class="form-section">
                    <h2 class="section-title">Informasi dasar</h2>

                    <!-- Gambar Produk -->
                    <div class="form-group">
                        <label for="gambar" class="label-required">Gambar</label>
                        <p class="form-hint">Dimensi: 600 x 600 piksel. Ukuran maks. file: 2 MB. Format: JPG, JPEG, PNG.</p>
                        
                        <!-- Current Image Display -->
                        <div id="currentImageDisplay" class="current-image-display"></div>
                        
                        <!-- Upload New Image -->
                        <div class="image-upload-area" id="imageUploadArea">
                            <div class="upload-placeholder">
                                <span class="upload-icon">📤</span>
                                <p>Unggah gambar baru (opsional)</p>
                            </div>
                            <input type="file" id="gambar" name="photo" accept="image/*" style="display: none;">
                        </div>

                        <div id="imagePreview" class="image-preview"></div>
                    </div>

                    <!-- Nama Produk -->
                    <div class="form-group">
                        <label for="nama_produk" class="label-required">Nama produk</label>
                        <div class="input-wrapper">
                            <input type="text" id="nama_produk" name="name" placeholder="" maxlength="255" required>
                            <span class="char-count"><span id="namaCount">0</span>/255</span>
                        </div>
                    </div>

                    <!-- Multiple Category -->
                    <div class="form-group">
                        <label for="kategori" class="label-required">Kategori</label>
                        <p class="form-hint">Pilih satu atau lebih kategori yang sesuai dengan produk Anda</p>
                        
                        <!-- Category Dropdown dengan Multiple Selection -->
                        <div class="category-dropdown-wrapper">
                            <div class="category-dropdown" id="categoryDropdown">
                                <button type="button" class="category-dropdown-btn" id="categoryDropdownBtn">
                                    <span id="categorySelectedText">Pilih Kategori</span>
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
                        
                        <!-- Hidden inputs untuk categories yang dipilih -->
                        <div id="selectedCategoriesContainer"></div>
                    </div>
                </section>

                <!-- Section: Detail Produk -->
                <section id="detail-produk" class="form-section">
                    <h2 class="section-title">Detail produk</h2>

                    <!-- Deskripsi -->
                    <div class="form-group">
                        <label for="deskripsi" class="label-required">Deskripsi</label>
                        <div id="quill-editor" class="quill-editor"></div>
                        <textarea id="deskripsi" name="description" style="display: none;" required></textarea>
                        <p class="form-hint"><span id="deskripsiCount">0</span>/2000 karakter</p>
                    </div>
                </section>

                <!-- Section: Info Penjualan -->
                <section id="info-penjualan" class="form-section">
                    <h2 class="section-title">Info penjualan</h2>

                    <div class="form-row">
                        <!-- Harga Jual -->
                        <div class="form-group">
                            <label for="harga_jual" class="label-required">Harga Jual</label>
                            <div class="input-wrapper">
                                <span class="currency">Rp</span>
                                <input type="number" id="harga_jual" name="price" placeholder="0" min="1000" required>
                            </div>
                        </div>

                        <!-- Kuantitas -->
                        <div class="form-group">
                            <label for="kuantitas" class="label-required">Kuantitas</label>
                            <input type="number" id="kuantitas" name="stock" placeholder="0" min="0" required>
                        </div>
                    </div>
                </section>
            </form>
        </main>
    </div>

    <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>
    <script src="/public/javascript/alert.js"></script>
    <script src="/public/javascript/seller/edit-product.js"></script>
</body>
</html>