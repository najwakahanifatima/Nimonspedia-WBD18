let productId = null;
let quillEditor;

const imageUploadArea = document.getElementById("imageUploadArea");
const imageInput = document.getElementById("gambar");
const imagePreview = document.getElementById("imagePreview");

checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/explore',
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

    initializeQuillEditor();
    loadCategories();
    loadStoreInfo(); 
    loadProductData();
    setupEventListeners();
}

function initializeQuillEditor() {
    quillEditor = new Quill('#quill-editor', {
        theme: 'snow',
        placeholder: 'Masukan kata kunci terkait manfaat, fitur, merek, dan deskripsi produk...',
        modules: {
            toolbar: [
                [{ 'header': [1, 2, 3, false] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                [{ 'color': [] }, { 'background': [] }],
                [{ 'align': [] }],
                ['link'],
                ['clean']
            ]
        }
    });

    // Update hidden textarea when content changes
    quillEditor.on('text-change', function() {
        const htmlContent = quillEditor.root.innerHTML;
        const textContent = quillEditor.getText();
        
        // Update hidden textarea
        document.getElementById('deskripsi').value = htmlContent;
        
        // Update character count
        const charCount = textContent.trim().length;
        document.getElementById('deskripsiCount').textContent = charCount;
        
        // Check if exceeds limit
        if (charCount > 2000) {
            document.querySelector('.form-hint').style.color = '#dc3545';
        } else {
            document.querySelector('.form-hint').style.color = '#999';
        }
    });
}

function loadStoreInfo() {
    fetch('/api/seller/store')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('previewStore').textContent = data.data.store_name || 'Nama Toko';
        }
    })
    .catch(error => console.error('Error loading store info:', error));
}

function setupEventListeners() {

    imageUploadArea.addEventListener("click", () => imageInput.click());
    imageInput.addEventListener("change", handleImageUpload);

    // Form input listeners
    document.getElementById("nama_produk").addEventListener("input", updateNamaCounter);
    document.getElementById("deskripsi").addEventListener("input", updateDeskripsiCounter);
    document.getElementById("harga_jual").addEventListener("input", updatePreviewPrice);
    document.getElementById("kuantitas").addEventListener("input", updatePreviewStock);
    
    // Kategori listener
    document.getElementById("kategori").addEventListener("change", updatePreviewCategory);

    // Form submission
    document.getElementById("productForm").addEventListener("submit", handleFormSubmit);
    document.getElementById("submitFormBtn").addEventListener("click", handleSubmitButtonClick);
}

function loadCategories() {
    fetch('/api/seller/products/categories')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const select = document.getElementById('kategori');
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
            showEditForm();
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

function updatePreviewCategory() {
    const select = document.getElementById("kategori");
    const selectedOption = select.options[select.selectedIndex];
    const categoryText = selectedOption.text !== 'Pilih Kategori' ? selectedOption.text : 'Kategori';
    document.getElementById("previewCategory").textContent = categoryText;
}


function populateForm(product) {
    // Update page title to product name
    document.getElementById('pageTitle').textContent = product.product_name || 'Edit Produk';
    
    // Populate form fields
    document.getElementById('nama_produk').value = product.product_name || '';
    document.getElementById('deskripsi').value = product.description || '';
    document.getElementById('harga_jual').value = product.price || '';
    document.getElementById('kuantitas').value = product.stock || '';


    // Populate Quill editor
    if (product.description) {
        quillEditor.root.innerHTML = product.description;
        document.getElementById('deskripsi').value = product.description;
        
        const textContent = quillEditor.getText();
        document.getElementById('deskripsiCount').textContent = textContent.trim().length;
    }

    // Set category
    if (product.category_ids && product.category_ids.length > 0) {
        document.getElementById('kategori').value = product.category_ids[0];
        updatePreviewCategory();
    }

    // Update counters and preview
    updateNamaCounter();
    updateDeskripsiCounter();
    updatePreviewPrice();
    updatePreviewStock();
    updatePreviewName();

    // Display current image
    displayCurrentImage(product.main_image_path);

    // Enable submit button since all fields are populated
    const submitBtn = document.getElementById("submitFormBtn");
    submitBtn.disabled = false;
    submitBtn.style.background = "#1ba098";
    submitBtn.style.cursor = "pointer";
}

function displayCurrentImage(imagePath) {
    const currentImageDisplay = document.getElementById('currentImageDisplay');
    const previewImage = document.getElementById('previewImage');
    
    if (imagePath) {
        currentImageDisplay.innerHTML = `
            <span class="current-image-label">Gambar saat ini:</span>
            <img src="${imagePath}" alt="Current product image">
        `;
        
        // Update sidebar preview
        previewImage.innerHTML = `<img src="${imagePath}" alt="Preview">`;
    } else {
        currentImageDisplay.innerHTML = `
            <span class="current-image-label">Gambar saat ini:</span>
            <div style="width: 200px; height: 150px; background: #eee; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #666;">
                Tidak ada gambar
            </div>
        `;
    }
}

// Event Handler
function handleImageUpload(e) {
    const file = e.target.files[0];

    if (file) {
        // Validasi ukuran file
        if (file.size > 2 * 1024 * 1024) {
            showCustomAlert('error', "File terlalu besar. Maksimal 2MB");
            this.value = "";
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            showCustomAlert('error', "Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WebP");
            this.value = "";
            return;
        }

        // Preview gambar baru
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.innerHTML = `
                <div class="preview-item">
                    <img src="${e.target.result}" alt="New preview">
                    <button type="button" class="remove-btn" onclick="removeNewImage()">×</button>
                </div>
            `;
            document.getElementById("previewImage").innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
}

function removeNewImage() {
    imageInput.value = "";
    imagePreview.innerHTML = "";
    
    // Restore original image in preview
    const currentImg = document.querySelector('#currentImageDisplay img');
    if (currentImg) {
        document.getElementById("previewImage").innerHTML = `<img src="${currentImg.src}" alt="Preview">`;
    } else {
        document.getElementById("previewImage").innerHTML = '<span class="placeholder-icon">📦</span>';
    }
}

function updateNamaCounter() {
    const nama = document.getElementById("nama_produk").value;
    document.getElementById("namaCount").textContent = nama.length;
    updatePreviewName();
}

function updateDeskripsiCounter() {
    const deskripsi = document.getElementById("deskripsi").value;
    document.getElementById("deskripsiCount").textContent = deskripsi.length;
}

function updatePreviewName() {
    const nama = document.getElementById("nama_produk").value;
    document.getElementById("previewName").textContent = nama || "Nama Produk";
}

function updatePreviewPrice() {
    const harga = parseInt(document.getElementById("harga_jual").value) || 0;
    document.getElementById("previewPrice").textContent = "Rp " + harga.toLocaleString("id-ID");
}

function updatePreviewStock() {
    const stok = parseInt(document.getElementById("kuantitas").value) || 0;
    document.getElementById("previewStock").textContent = "Stok: " + stok;
}

function handleSubmitButtonClick(e) {
    e.preventDefault();
    
    if (this.disabled) {
        showCustomAlert('error', "Gagal Memperbarui: Ada masalah dengan form");
        return;
    }
    
    document.getElementById("productForm").dispatchEvent(new Event('submit'));
}

function handleFormSubmit(e) {
    e.preventDefault();

    const submitBtn = document.getElementById("submitFormBtn");
    const originalText = submitBtn.textContent;
    
    submitBtn.disabled = true;
    submitBtn.textContent = "Memperbarui...";

    const formData = new FormData(this);
    formData.append('_method', 'PUT');

    fetch(`/api/seller/products/${productId}`, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showCustomAlert('success', 'Produk berhasil diperbarui!');
            window.location.href = '/seller/products';
        } else {
            showCustomAlert('error', 'Error: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showCustomAlert('error', 'Network error. Silakan coba lagi.');
    })
    .finally(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    });
}

function showEditForm() {
    document.getElementById('sidebar').style.display = 'block';
    document.getElementById('editForm').style.display = 'block';
}

function showError(message) {
    const errorDiv = document.getElementById('error');
    const errorMessage = document.getElementById('errorMessage');
    
    errorMessage.textContent = message;
    errorDiv.style.display = 'block';
}

function goBack() {
    window.location.href = '/seller/products';
}

document.addEventListener("DOMContentLoaded", () => {
    // Callback aja
});