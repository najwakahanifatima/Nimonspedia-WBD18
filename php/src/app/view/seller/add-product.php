<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tambah Produk - Seller</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f5f5; }
        .navbar { background: #333; color: white; padding: 1rem; display: flex; justify-content: space-between; align-items: center; }
        .navbar a { color: white; text-decoration: none; margin: 0 1rem; }
        .container { max-width: 800px; margin: 2rem auto; padding: 0 1rem; }
        .form-container { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .form-group { margin-bottom: 1.5rem; }
        .form-group label { display: block; margin-bottom: 0.5rem; font-weight: bold; }
        .form-group input, .form-group textarea, .form-group select { width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; }
        .form-group textarea { resize: vertical; min-height: 100px; }
        .btn { padding: 0.75rem 1.5rem; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 1rem; }
        .btn:hover { background: #0056b3; }
        .btn:disabled { background: #6c757d; cursor: not-allowed; }
        .btn-secondary { background: #6c757d; }
        .btn-secondary:hover { background: #545b62; }
        .actions { display: flex; gap: 1rem; margin-top: 2rem; }
        .file-preview { margin-top: 0.5rem; max-width: 200px; }
        .loading { text-align: center; padding: 1rem; }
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
            <a href="/public/guest.php" onclick="logout()">Logout</a>
        </div>
    </nav>

    <div class="container">
        <div class="form-container">
            <h1>Tambah Produk Baru</h1>

            <form id="productForm">
                <div class="form-group">
                    <label for="name">Nama Produk *</label>
                    <input type="text" id="name" name="name" required maxlength="200">
                    <small>Maksimal 200 karakter</small>
                </div>

                <div class="form-group">
                    <label for="description">Deskripsi Produk *</label>
                    <textarea id="description" name="description" required maxlength="1000" placeholder="Jelaskan produk Anda secara detail..."></textarea>
                    <small>Maksimal 1000 karakter</small>
                </div>

                <div class="form-group">
                    <label for="category">Kategori *</label>
                    <select id="category" name="category_ids[]" required>
                        <option value="">Pilih Kategori</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="price">Harga *</label>
                    <input type="number" id="price" name="price" required min="1000" placeholder="Minimal Rp 1.000">
                    <small>Minimal Rp 1.000</small>
                </div>

                <div class="form-group">
                    <label for="quantity">Stok *</label>
                    <input type="number" id="quantity" name="quantity" required min="0" placeholder="Jumlah stok tersedia">
                </div>

                <div class="form-group">
                    <label for="photo">Foto Produk</label>
                    <input type="file" id="photo" name="photo" accept="image/*">
                    <small>Format: JPG, PNG, WEBP. Maksimal 2MB</small>
                    <div id="photoPreview" class="file-preview"></div>
                </div>

                <div class="actions">
                    <button type="submit" class="btn" id="submitBtn">Simpan Produk</button>
                    <button type="button" class="btn btn-secondary" onclick="goBack()">Batal</button>
                </div>
            </form>
        </div>
    </div>

    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                loadCategories();
            }
        });

        document.getElementById('photo').addEventListener('change', function(e) {
            const file = e.target.files[0];
            const preview = document.getElementById('photoPreview');
            
            if (file) {
                if (file.size > 2 * 1024 * 1024) {
                    alert('File terlalu besar. Maksimal 2MB');
                    this.value = '';
                    preview.innerHTML = '';
                    return;
                }

                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.innerHTML = `<img src="${e.target.result}" style="max-width: 200px; max-height: 200px; border-radius: 4px;">`;
                };
                reader.readAsDataURL(file);
            } else {
                preview.innerHTML = '';
            }
        });

        function loadCategories() {
            fetch('/api/seller/products/categories')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    const select = document.getElementById('category');
                    data.data.forEach(category => {
                        const option = document.createElement('option');
                        option.value = category.category_id;
                        option.textContent = category.name;
                        select.appendChild(option);
                    });
                }
            })
            .catch(error => console.error('Error loading categories:', error));
        }

        document.getElementById('productForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const submitBtn = document.getElementById('submitBtn');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Menyimpan...';

            const formData = new FormData(this);

            fetch('/api/seller/products', {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Produk berhasil ditambahkan!');
                    window.location.href = '/seller/products';
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Network error. Silakan coba lagi.');
            })
            .finally(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            });
        });

        function goBack() {
            window.location.href = '/seller/products';
        }

        function logout() {
            window.location.href = '/public/guest.php';
        }
    </script>
</body>
</html>