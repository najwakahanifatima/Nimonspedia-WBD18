<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Produk - Seller</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f5f5; }
        .container { max-width: 800px; margin: 2rem auto; padding: 0 1rem; }
        .form-container { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .form-group { margin-bottom: 1.5rem; }
        .form-group label { display: block; margin-bottom: 0.5rem; font-weight: bold; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; box-sizing: border-box; }
        .form-group textarea { resize: vertical; min-height: 100px; }
        .form-group small { color: #666; font-size: 0.875rem; }
        .actions { display: flex; gap: 1rem; margin-top: 2rem; }
        .btn { padding: 0.75rem 1.5rem; border: none; border-radius: 4px; cursor: pointer; font-size: 1rem; }
        .btn-primary { background: #007bff; color: white; }
        .btn-primary:hover { background: #0056b3; }
        .btn-primary:disabled { background: #6c757d; cursor: not-allowed; }
        .btn-secondary { background: #6c757d; color: white; }
        .btn-secondary:hover { background: #5a6268; }
        .file-preview { margin-top: 0.5rem; }
        .current-image { margin-top: 0.5rem; }
        .loading { text-align: center; padding: 2rem; }
        .error { color: #dc3545; background: #f8d7da; padding: 1rem; border-radius: 4px; margin-bottom: 1rem; }
    </style>
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar_seller.php'; ?>

    <div class="container">
        <div class="form-container">
            <div id="loading" class="loading">
                <p>Loading product data...</p>
            </div>

            <div id="error" class="error" style="display: none;"></div>

            <div id="editForm" style="display: none;">
                <h1>Edit Produk</h1>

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
                        <label for="stock">Stok *</label>
                        <input type="number" id="stock" name="stock" required min="0" placeholder="Jumlah stok tersedia">
                    </div>

                    <div class="form-group">
                        <label for="photo">Foto Produk</label>
                        <div id="currentImage" class="current-image"></div>
                        <input type="file" id="photo" name="photo" accept="image/*">
                        <small>Format: JPG, PNG, WEBP. Maksimal 2MB. Kosongkan jika tidak ingin mengubah gambar.</small>
                        <div id="photoPreview" class="file-preview"></div>
                    </div>

                    <div class="actions">
                        <button type="submit" class="btn btn-primary" id="submitBtn">Update Produk</button>
                        <button type="button" class="btn btn-secondary" onclick="goBack()">Batal</button>
                    </div>
                </form>
            </div>
        </div>
    </div>

    <script>
        let productId = null;

        checkAuth({
            requireAuth: true,
            allowedRoles: ['SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                initEditProduct();
            }
        });

        function initEditProduct() {
            const urlParams = new URLSearchParams(window.location.search);
            productId = urlParams.get('id');

            if (!productId) {
                showError('Product ID tidak ditemukan dalam URL');
                return;
            }

            loadCategories();
            loadProductData();
        }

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

        function loadProductData() {
            fetch(`/api/seller/products/${productId}`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('loading').style.display = 'none';

                if (data.success) {
                    populateForm(data.data);
                    document.getElementById('editForm').style.display = 'block';
                } else {
                    showError(data.message || 'Gagal memuat data produk');
                }
            })
            .catch(error => {
                document.getElementById('loading').style.display = 'none';
                console.error('Error loading product:', error);
                showError('Network error saat memuat data produk');
            });
        }

        function populateForm(product) {
            document.getElementById('name').value = product.product_name || '';
            document.getElementById('description').value = product.description || '';
            document.getElementById('price').value = product.price || '';
            document.getElementById('stock').value = product.stock || '';

            if (product.category_ids && product.category_ids.length > 0) {
                document.getElementById('category').value = product.category_ids[0];
            }

            if (product.main_image_path) {
                document.getElementById('currentImage').innerHTML = `
                    <label>Gambar saat ini:</label><br>
                    <img src="${product.main_image_path}" style="max-width: 200px; max-height: 200px; border-radius: 4px; border: 1px solid #ddd;">
                `;
            } else {
                document.getElementById('currentImage').innerHTML = `
                    <label>Gambar saat ini:</label><br>
                    <div style="width: 200px; height: 150px; background: #eee; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #666;">
                        Tidak ada gambar
                    </div>
                `;
            }
        }

        function showError(message) {
            const errorDiv = document.getElementById('error');
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }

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
                    preview.innerHTML = `
                        <label>Gambar baru (preview):</label><br>
                        <img src="${e.target.result}" style="max-width: 200px; max-height: 200px; border-radius: 4px; border: 2px solid #007bff;">
                    `;
                };
                reader.readAsDataURL(file);
            } else {
                preview.innerHTML = '';
            }
        });

        // Form submission
        document.getElementById('productForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const submitBtn = document.getElementById('submitBtn');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Updating...';

            const formData = new FormData(this);
            formData.append('_method', 'PUT');

            fetch(`/api/seller/products/${productId}`, {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Produk berhasil diupdate!');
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