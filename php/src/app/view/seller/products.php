<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kelola Produk - Seller</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f5f5; }
        .navbar { background: #333; color: white; padding: 1rem; display: flex; justify-content: space-between; align-items: center; }
        .navbar a { color: white; text-decoration: none; margin: 0 1rem; }
        .container { max-width: 1200px; margin: 2rem auto; padding: 0 1rem; }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
        .btn { padding: 0.5rem 1rem; background: #007bff; color: white; text-decoration: none; border: none; border-radius: 4px; cursor: pointer; }
        .btn:hover { background: #0056b3; }
        .btn-danger { background: #dc3545; }
        .btn-danger:hover { background: #c82333; }
        .controls { background: white; padding: 1rem; border-radius: 8px; margin-bottom: 1rem; display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; }
        .controls input, .controls select { padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; }
        .table-container { background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 1rem; text-align: left; border-bottom: 1px solid #eee; }
        th { background: #f8f9fa; font-weight: bold; }
        .product-img { width: 50px; height: 50px; object-fit: cover; border-radius: 4px; }
        .pagination { display: flex; justify-content: center; gap: 0.5rem; margin-top: 1rem; }
        .pagination button { padding: 0.5rem 1rem; border: 1px solid #ddd; background: white; cursor: pointer; }
        .pagination button.active { background: #007bff; color: white; }
        .loading { text-align: center; padding: 2rem; }
        .empty-state { text-align: center; padding: 3rem; }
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
        </div>
        <div>
            <span id="storeBalance">Balance: Loading...</span>
            <a href="/public/guest.php" onclick="logout()">Logout</a>
        </div>
    </nav>

    <div class="container">
        <div class="header">
            <h1>Kelola Produk</h1>
            <a href="/seller/products/add" class="btn">➕ Tambah Produk Baru</a>
        </div>

        <!-- Controls -->
        <div class="controls">
            <input type="text" id="searchInput" placeholder="Cari produk..." style="min-width: 200px;">
            
            <select id="categoryFilter">
                <option value="">Semua Kategori</option>
            </select>
            
            <select id="sortBy">
                <option value="name">Urutkan: Nama</option>
                <option value="price">Urutkan: Harga</option>
                <option value="quantity">Urutkan: Stok</option>
            </select>
            
            <select id="sortOrder">
                <option value="asc">A-Z / Rendah-Tinggi</option>
                <option value="desc">Z-A / Tinggi-Rendah</option>
            </select>

            <select id="limitSelect">
                <option value="8">8 per halaman</option>
                <option value="4">4 per halaman</option>
                <option value="12">12 per halaman</option>
                <option value="20">20 per halaman</option>
            </select>
        </div>

        <div class="table-container">
            <div id="loading" class="loading">
                <p>Loading produk...</p>
            </div>

            <div id="emptyState" class="empty-state" style="display: none;">
                <h3>Belum ada produk</h3>
                <p>Mulai dengan menambahkan produk pertama Anda</p>
                <a href="/seller/products/add" class="btn">Tambah Produk Pertama</a>
            </div>

            <table id="productsTable" style="display: none;">
                <thead>
                    <tr>
                        <th>Gambar</th>
                        <th>Nama Produk</th>
                        <th>Kategori</th>
                        <th>Harga</th>
                        <th>Stok</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody id="productsBody">
                </tbody>
            </table>
        </div>

        <div id="pagination" class="pagination" style="display: none;"></div>
    </div>

    <script>
        let currentPage = 1;
        let currentLimit = 8;
        let searchTimeout;

        checkAuth({
            requireAuth: true,
            allowedRoles: ['SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                loadCategories();
                loadProducts();
            }
        });

        document.getElementById('searchInput').addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentPage = 1;
                loadProducts();
            }, 500);
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            currentPage = 1;
            loadProducts();
        });

        document.getElementById('sortBy').addEventListener('change', () => {
            currentPage = 1;
            loadProducts();
        });

        document.getElementById('sortOrder').addEventListener('change', () => {
            currentPage = 1;
            loadProducts();
        });

        document.getElementById('limitSelect').addEventListener('change', function() {
            currentLimit = parseInt(this.value);
            currentPage = 1;
            loadProducts();
        });

        function loadCategories() {
            fetch('/api/seller/products/categories')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const select = document.getElementById('categoryFilter');
                    data.data.forEach(category => {
                        const option = document.createElement('option');
                        option.value = category.name;
                        option.textContent = category.name;
                        select.appendChild(option);
                    });
                }
            });
        }

        function loadProducts() {
            const search = document.getElementById('searchInput').value;
            const category = document.getElementById('categoryFilter').value;
            const sort = document.getElementById('sortBy').value;
            const order = document.getElementById('sortOrder').value;

            const params = new URLSearchParams({
                page: currentPage,
                limit: currentLimit,
                sort: sort,
                order: order
            });

            if (search) params.append('search', search);
            if (category) params.append('category', category);

            document.getElementById('loading').style.display = 'block';
            document.getElementById('productsTable').style.display = 'none';
            document.getElementById('emptyState').style.display = 'none';
            document.getElementById('pagination').style.display = 'none';

            fetch(`/api/seller/products?${params}`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('loading').style.display = 'none';

                if (data.success) {
                    if (data.data.length === 0) {
                        document.getElementById('emptyState').style.display = 'block';
                    } else {
                        displayProducts(data.data);
                        displayPagination(data.pagination);
                        document.getElementById('productsTable').style.display = 'table';
                        document.getElementById('pagination').style.display = 'flex';
                    }
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                document.getElementById('loading').style.display = 'none';
                console.error('Error:', error);
                alert('Network error');
            });
        }

        function displayProducts(products) {
            const tbody = document.getElementById('productsBody');
            tbody.innerHTML = '';

            products.forEach(product => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>
                        <div style="width: 50px; height: 50px; background: #eee; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 12px;">
                            No Image
                        </div>
                    </td>
                    <td><strong>${product.name}</strong></td>
                    <td>${product.categories || 'Uncategorized'}</td>
                    <td>Rp ${new Intl.NumberFormat('id-ID').format(product.price)}</td>
                    <td>
                        <span style="color: ${product.quantity < 10 ? 'red' : 'black'}">
                            ${product.quantity}
                        </span>
                    </td>
                    <td>
                        <span style="color: ${product.quantity > 0 ? 'green' : 'red'}">
                            ${product.quantity > 0 ? 'Tersedia' : 'Habis'}
                        </span>
                    </td>
                    <td>
                        <button onclick="editProduct(${product.product_id})" class="btn" style="font-size: 12px; padding: 0.25rem 0.5rem; margin-right: 0.5rem;">Edit</button>
                        <button onclick="deleteProduct(${product.product_id})" class="btn btn-danger" style="font-size: 12px; padding: 0.25rem 0.5rem;">Hapus</button>
                    </td>
                `;
                tbody.appendChild(row);
            });
        }

        function displayPagination(pagination) {
            const container = document.getElementById('pagination');
            container.innerHTML = '';

            if (pagination.current_page > 1) {
                const prevBtn = document.createElement('button');
                prevBtn.textContent = '← Previous';
                prevBtn.onclick = () => {
                    currentPage = pagination.current_page - 1;
                    loadProducts();
                };
                container.appendChild(prevBtn);
            }

            for (let i = 1; i <= pagination.total_pages; i++) {
                const pageBtn = document.createElement('button');
                pageBtn.textContent = i;
                pageBtn.className = i === pagination.current_page ? 'active' : '';
                pageBtn.onclick = () => {
                    currentPage = i;
                    loadProducts();
                };
                container.appendChild(pageBtn);
            }

            if (pagination.current_page < pagination.total_pages) {
                const nextBtn = document.createElement('button');
                nextBtn.textContent = 'Next →';
                nextBtn.onclick = () => {
                    currentPage = pagination.current_page + 1;
                    loadProducts();
                };
                container.appendChild(nextBtn);
            }
        }

        function editProduct(productId) {
            window.location.href = `/seller/products/edit?id=${productId}`;
        }

        function deleteProduct(productId) {
            if (confirm('Apakah Anda yakin ingin menghapus produk ini?')) {
                fetch(`/api/seller/products/${productId}`, {
                    method: 'DELETE'
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        alert('Produk berhasil dihapus');
                        loadProducts();
                    } else {
                        alert('Error: ' + data.message);
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    alert('Network error');
                });
            }
        }

        function logout() {
            window.location.href = '/public/guest.php';
        }
    </script>
</body>
</html>