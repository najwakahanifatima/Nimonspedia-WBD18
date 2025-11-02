let productId = null;
let quillEditor;
let selectedCategoryIds = [];
let allCategories = [];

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
    setupCategoryDropdown(); 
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

    quillEditor.on('text-change', function() {
        const htmlContent = quillEditor.root.innerHTML;
        const textContent = quillEditor.getText();
        
        document.getElementById('deskripsi').value = htmlContent;
        
        const charCount = textContent.trim().length;
        document.getElementById('deskripsiCount').textContent = charCount;
        
        if (charCount > 2000) {
            document.querySelector('.form-hint').style.color = '#dc3545';
        } else {
            document.querySelector('.form-hint').style.color = '#999';
        }
    });
}

function loadStoreInfo() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/seller/store', true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    document.getElementById('previewStore').textContent = data.data.store_name || 'Nama Toko';
                }
            } catch (error) {
                console.error('Error parsing store info:', error);
            }
        } else {
            console.error('Error loading store info:', xhr.status);
        }
    };
    
    xhr.onerror = function() {
        console.error('Network error loading store info');
    };
    
    xhr.send();
}

function setupEventListeners() {
    imageUploadArea.addEventListener("click", () => imageInput.click());
    imageInput.addEventListener("change", handleImageUpload);

    // Form input listeners
    document.getElementById("nama_produk").addEventListener("input", updateNamaCounter);
    document.getElementById("deskripsi").addEventListener("input", updateDeskripsiCounter);
    document.getElementById("harga_jual").addEventListener("input", updatePreviewPrice);

    // Form submission
    document.getElementById("productForm").addEventListener("submit", handleFormSubmit);
    document.getElementById("submitFormBtn").addEventListener("click", handleSubmitButtonClick);
}

function loadCategories() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/seller/products/categories', true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    allCategories = data.data;
                    renderCategoryOptions(allCategories);
                }
            } catch (error) {
                console.error('Error parsing categories:', error);
            }
        } else {
            console.error('Error loading categories:', xhr.status);
        }
    };
    
    xhr.onerror = function() {
        console.error('Network error loading categories');
    };
    
    xhr.send();
}

function setupCategoryDropdown() {
    const dropdownBtn = document.getElementById('categoryDropdownBtn');
    const dropdownContent = document.getElementById('categoryDropdownContent');
    const categorySearchInput = document.getElementById('categorySearchInput');
    const categoryClearBtn = document.getElementById('categoryClearBtn');
    const categoryApplyBtn = document.getElementById('categoryApplyBtn');

    if (!dropdownBtn || !dropdownContent) {
        console.error('❌ Category dropdown elements not found');
        return;
    }

    // Toggle dropdown
    dropdownBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        dropdownContent.classList.toggle('show');
        dropdownBtn.classList.toggle('active');
    });

    // Category search
    if (categorySearchInput) {
        categorySearchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            filterCategoryOptions(searchTerm);
        });
    }

    // Clear all categories
    if (categoryClearBtn) {
        categoryClearBtn.addEventListener('click', function() {
            selectedCategoryIds = [];
            updateCategoryCheckboxes();
            updateCategoryButtonText();
            updateSelectedCategoriesDisplay();
            updateHiddenInputs();
            updatePreviewCategory();
        });
    }

    // Apply selection
    if (categoryApplyBtn) {
        categoryApplyBtn.addEventListener('click', function() {
            dropdownContent.classList.remove('show');
            dropdownBtn.classList.remove('active');
        });
    }

    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
        if (!document.getElementById('categoryDropdown').contains(e.target)) {
            dropdownContent.classList.remove('show');
            dropdownBtn.classList.remove('active');
        }
    });
}

function renderCategoryOptions(categories) {
    const categoryOptions = document.getElementById('categoryOptions');
    if (!categoryOptions) return;
    
    categoryOptions.innerHTML = '';

    categories.forEach(category => {
        const option = document.createElement('div');
        option.className = 'category-option';
        option.innerHTML = `
            <input type="checkbox" 
                   id="cat-${category.category_id}" 
                   value="${category.category_id}" 
                   ${selectedCategoryIds.includes(category.category_id) ? 'checked' : ''}>
            <label for="cat-${category.category_id}">${category.name}</label>
        `;

        const checkbox = option.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', function() {
            const categoryId = parseInt(this.value);
            
            if (this.checked) {
                if (!selectedCategoryIds.includes(categoryId)) {
                    selectedCategoryIds.push(categoryId);
                }
            } else {
                selectedCategoryIds = selectedCategoryIds.filter(id => id !== categoryId);
            }
            
            updateCategoryButtonText();
            updateSelectedCategoriesDisplay();
            updateHiddenInputs();
            updatePreviewCategory();
        });

        categoryOptions.appendChild(option);
    });
}

function filterCategoryOptions(searchTerm) {
    const filteredCategories = allCategories.filter(category => 
        category.name.toLowerCase().includes(searchTerm)
    );
    renderCategoryOptions(filteredCategories);
}

function updateCategoryButtonText() {
    const buttonText = document.getElementById('categorySelectedText');
    if (!buttonText) return;
    
    if (selectedCategoryIds.length === 0) {
        buttonText.innerHTML = 'Pilih Kategori';
    } else if (selectedCategoryIds.length === 1) {
        const category = allCategories.find(cat => cat.category_id === selectedCategoryIds[0]);
        buttonText.innerHTML = category ? category.name : 'Kategori Terpilih';
    } else {
        buttonText.innerHTML = `${selectedCategoryIds.length} Kategori Terpilih <span class="category-selected-badge">${selectedCategoryIds.length}</span>`;
    }
}

function updateSelectedCategoriesDisplay() {
    let selectedDisplay = document.getElementById('selectedCategoriesDisplay');
    
    if (!selectedDisplay) {
        selectedDisplay = document.createElement('div');
        selectedDisplay.id = 'selectedCategoriesDisplay';
        selectedDisplay.className = 'selected-categories';
        
        const container = document.querySelector('.category-dropdown-wrapper');
        if (container) {
            container.appendChild(selectedDisplay);
        }
    }
    
    selectedDisplay.innerHTML = '';
    
    selectedCategoryIds.forEach(categoryId => {
        const category = allCategories.find(cat => cat.category_id === categoryId);
        if (category) {
            const tag = document.createElement('span');
            tag.className = 'selected-category-tag';
            tag.innerHTML = `
                ${category.name}
                <button type="button" class="remove-category" onclick="removeCategory(${categoryId})">×</button>
            `;
            selectedDisplay.appendChild(tag);
        }
    });
}

function updateCategoryCheckboxes() {
    document.querySelectorAll('#categoryOptions input[type="checkbox"]').forEach(checkbox => {
        const categoryId = parseInt(checkbox.value);
        checkbox.checked = selectedCategoryIds.includes(categoryId);
    });
}

function updateHiddenInputs() {
    const container = document.getElementById('selectedCategoriesContainer');
    if (!container) return;
    
    container.innerHTML = '';
    
    selectedCategoryIds.forEach(categoryId => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'category_ids[]';
        input.value = categoryId;
        container.appendChild(input);
    });
}

function updatePreviewCategory() {
    const categoryNames = selectedCategoryIds.map(id => {
        const category = allCategories.find(cat => cat.category_id === id);
        return category ? category.name : '';
    }).filter(name => name);
    
    const categoryText = categoryNames.length > 0 ? categoryNames.join(', ') : 'Kategori';
    document.getElementById("previewCategory").textContent = categoryText;
}

function removeCategory(categoryId) {
    selectedCategoryIds = selectedCategoryIds.filter(id => id !== categoryId);
    updateCategoryCheckboxes();
    updateCategoryButtonText();
    updateSelectedCategoriesDisplay();
    updateHiddenInputs();
    updatePreviewCategory();
}

function loadProductData() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/api/seller/products/${productId}`, true);
    
    xhr.onload = function() {
        document.getElementById('loading').style.display = 'none';
        
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    populateForm(data.data);
                    showEditForm();
                } else {
                    showError(data.message || 'Gagal memuat data produk');
                }
            } catch (error) {
                console.error('Error parsing product data:', error);
                showError('Network error saat memuat data produk');
            }
        } else {
            showError('HTTP Error: ' + xhr.status);
        }
    };
    
    xhr.onerror = function() {
        document.getElementById('loading').style.display = 'none';
        console.error('Network error loading product');
        showError('Network error saat memuat data produk');
    };
    
    xhr.send();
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

    if (product.category_ids && product.category_ids.length > 0) {
        selectedCategoryIds = [...product.category_ids]; // Copy array
        updateCategoryCheckboxes();
        updateCategoryButtonText();
        updateSelectedCategoriesDisplay();
        updateHiddenInputs();
        updatePreviewCategory();
    }

    if (product.main_image_path) {
        const imagePath = product.main_image_path.includes('/public/uploads/products/') 
            ? product.main_image_path 
            : `/public/uploads/products/${product.main_image_path}`;
        updatePreviewImage(imagePath);
    }

    // Update counters and preview
    updateNamaCounter();
    updateDeskripsiCounter();
    updatePreviewPrice();
    updatePreviewName();

    // Display current image
    displayCurrentImage(product.main_image_path);

    // Enable submit button since all fields are populated
    const submitBtn = document.getElementById("submitFormBtn");
    submitBtn.disabled = false;
    submitBtn.style.background = "#1ba098";
    submitBtn.style.cursor = "pointer";
}

function updatePreviewImage(imageSrc) {
    const previewImage = document.getElementById("previewImage");
    
    if (imageSrc) {
        previewImage.src = imageSrc;
        previewImage.style.display = 'block';
    } else {
        previewImage.src = '';
        previewImage.style.display = 'none';
    }
}

function displayCurrentImage(imagePath) {
    const currentImageDisplay = document.getElementById('currentImageDisplay');
    const previewImage = document.getElementById('previewImage');
    
    if (imagePath) {
        currentImageDisplay.innerHTML = `
            <span class="current-image-label">Gambar saat ini:</span>
            <img src="${imagePath}" alt="Current product image">
        `;
        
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

function handleImageUpload(e) {
    const file = e.target.files[0];

    if (file) {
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

        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.innerHTML = `
                <div class="preview-item">
                    <img src="${e.target.result}" alt="New preview">
                    <button type="button" class="remove-btn" onclick="removeNewImage()">×</button>
                </div>
            `;
            updatePreviewImage(e.target.result);
        };
        reader.readAsDataURL(file);
    }
}

function removeNewImage() {
    imageInput.value = "";
    imagePreview.innerHTML = "";
    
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

    const formData = new FormData(e.target);
    formData.append('_method', 'PUT');

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/seller/products/${productId}`, true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    showCustomAlert('success', 'Produk berhasil diperbarui!');
                    setTimeout(() => {
                        window.location.href = '/seller/products';
                    }, 1500);
                } else {
                    showCustomAlert('error', 'Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error parsing response:', error);
                showCustomAlert('error', 'Network error. Silakan coba lagi.');
            }
        } else {
            showCustomAlert('error', 'HTTP Error: ' + xhr.status);
        }
        
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    };
    
    xhr.onerror = function() {
        console.error('Network error updating product');
        showCustomAlert('error', 'Network error. Silakan coba lagi.');
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    };
    
    xhr.send(formData);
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

window.removeNewImage = removeNewImage;
window.removeCategory = removeCategory;
window.goBack = goBack;

document.addEventListener("DOMContentLoaded", () => {
    // Callback aja
});