let selectedCategoryIds = [];
let allCategories = [];
let quillEditor;

checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/explore',
    onSuccess: function(data) {
        initializeComponents();
    },
    onError: function(error) {
        console.error('Auth error:', error);
    }
});

function initializeComponents() {
    try {
        console.log('Initializing components...');
        
        // Check if required elements exist
        if (!document.getElementById('quill-editor')) {
            throw new Error('Quill editor element not found');
        }
        
        if (!document.getElementById('categoryDropdown')) {
            throw new Error('Category dropdown element not found');
        }

        initializeQuillEditor();
        setupCategoryDropdown();
        loadCategories();
        loadStoreInfo();
        setupEventListeners();
        updateProgress();
        
    } catch (error) {
        console.error('Error initializing components:', error);
        showCustomAlert('error', 'Error loading page: ' + error.message);
    }
}

function initializeQuillEditor() {
    try {
        if (typeof Quill === 'undefined') {
            throw new Error('Quill library not loaded');
        }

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

        // Add accessible names for toolbar buttons
        const toolbarLabels = {
            'ql-bold': 'Bold',
            'ql-italic': 'Italic',
            'ql-underline': 'Underline',
            'ql-strike': 'Strikethrough',
            'ql-list': 'List',
            'ql-header': 'Header level',
            'ql-color': 'Text color',
            'ql-background': 'Background color',
            'ql-align': 'Text alignment',
            'ql-link': 'Insert link',
            'ql-clean': 'Clear formatting'
        };

        // Tunggu rendered quill
        setTimeout(() => {
            Object.entries(toolbarLabels).forEach(([className, label]) => {
                document.querySelectorAll(`.${className}`).forEach(btn => {
                    btn.setAttribute('aria-label', label);
                    btn.setAttribute('title', label);
                });
            });

            document.querySelectorAll('.ql-picker-label').forEach(picker => {
                const parent = picker.closest('.ql-picker');
                if (parent) {
                    const type = parent.className.match(/ql-(\w+)/);
                    if (type && !picker.hasAttribute('aria-label')) {
                        picker.setAttribute('aria-label', `Select ${type[1]}`);
                        picker.setAttribute('title', `Select ${type[1]}`);
                    }
                }
            });
        }, 100);

        quillEditor.on('text-change', function() {
            const htmlContent = quillEditor.root.innerHTML;
            const textContent = quillEditor.getText();
            
            document.getElementById('deskripsi').value = htmlContent;
            document.getElementById('deskripsiCount').textContent = textContent.trim().length;
            updateProgress();
        });

        console.log('Quill editor initialized');
    } catch (error) {
        console.error('Quill initialization error:', error);
        throw error;
    }
}

function setupEventListeners() {
    // Image upload
    const imageUploadArea = document.getElementById("imageUploadArea");
    const imageInput = document.getElementById("gambar");
    
    if (imageUploadArea && imageInput) {
        imageUploadArea.addEventListener("click", () => imageInput.click());
        imageInput.addEventListener("change", handleImageUpload);
    }

    // Form fields
    const namaInput = document.getElementById("nama_produk");
    const hargaInput = document.getElementById("harga_jual");
    const kuantitasInput = document.getElementById("kuantitas");

    if (namaInput) {
        namaInput.addEventListener("input", function () {
            document.getElementById("namaCount").textContent = this.value.length;
            document.getElementById("previewName").textContent = this.value || "Nama Produk";
            updateProgress();
        });
    }

    if (hargaInput) {
        hargaInput.addEventListener("input", function () {
            const harga = Number.parseInt(this.value) || 0;
            document.getElementById("previewPrice").textContent = "Rp " + harga.toLocaleString("id-ID");
            updateProgress();
        });
    }

    if (kuantitasInput) {
        kuantitasInput.addEventListener("input", function () {
            const stok = Number.parseInt(this.value) || 0;
            updateProgress();
        });
    }

    // Form submission
    const productForm = document.getElementById("productForm");
    const submitBtn = document.getElementById("submitFormBtn");

    if (productForm) {
        productForm.addEventListener("submit", handleFormSubmit);
    }

    if (submitBtn) {
        submitBtn.addEventListener("click", function(e) {
            e.preventDefault();
            if (this.disabled) {
                showCustomAlert('error', "Gagal Mengirim: Lengkapi semua field yang diperlukan terlebih dahulu");
                return;
            }
            productForm.dispatchEvent(new Event('submit'));
        });
    }
}

function handleImageUpload(e) {
    const file = e.target.files[0];
    const imagePreview = document.getElementById("imagePreview");

    if (file) {
        if (file.size > 10 * 1024 * 1024) {
            showCustomAlert('error', "File terlalu besar. Maksimal 10MB");
            e.target.value = "";
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            showCustomAlert('error', "Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WebP");
            e.target.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.innerHTML = `
                <div class="preview-item">
                    <img src="${e.target.result}" alt="Preview">
                    <button type="button" class="remove-btn" onclick="removeImage()">×</button>
                </div>
            `;

            updatePreviewImage(e.target.result);
            updateProgress();
        };
        reader.readAsDataURL(file);
    }
}

function handleFormSubmit(e) {
    e.preventDefault();

    const submitBtn = document.getElementById("submitFormBtn");
    
    if (submitBtn.disabled) {
        showCustomAlert('error', "Gagal Mengirim: Lengkapi semua field yang diperlukan terlebih dahulu");
        return;
    }

    const quillText = quillEditor ? quillEditor.getText().trim() : '';
    if (quillText.length > 2000) {
        showCustomAlert('error', "Deskripsi terlalu panjang! Maksimal 2000 karakter.");
        return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Mengirim...";

    const formData = new FormData(e.target);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', "/api/seller/products", true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    showCustomAlert('success', "Produk berhasil ditambahkan!");
                    setTimeout(() => {
                        window.location.href = "/seller/products";
                    }, 1500);
                } else {
                    showCustomAlert('error', "Error: " + data.message);
                }
            } catch (error) {
                console.error('Error parsing response:', error);
                showCustomAlert('error', "Network error. Silakan coba lagi.");
            }
        } else {
            showCustomAlert('error', "HTTP Error: " + xhr.status);
        }
        
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    };
    
    xhr.onerror = function() {
        console.error('Network error adding product');
        showCustomAlert('error', "Network error. Silakan coba lagi.");
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    };
    
    xhr.send(formData);
}

function loadCategories() {
    console.log('Loading categories...');
    
    const xhr = new XMLHttpRequest();
    xhr.open('GET', "/api/seller/products/categories", true);
    
    xhr.onload = function() {
        console.log('Categories response status:', xhr.status);
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                console.log('Categories data:', data);
                if (data.success) {
                    allCategories = data.data;
                    renderCategoryOptions(allCategories);
                } else {
                    showCustomAlert('error', 'Gagal memuat kategori: ' + data.message);
                }
            } catch (error) {
                console.error('Error parsing categories:', error);
                showCustomAlert('error', 'Error loading categories: ' + error.message);
            }
        } else {
            showCustomAlert('error', 'HTTP Error loading categories: ' + xhr.status);
        }
    };
    
    xhr.onerror = function() {
        console.error('Network error loading categories');
        showCustomAlert('error', 'Error loading categories: Network error');
    };
    
    xhr.send();
}

function loadStoreInfo() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/seller/store', true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    document.getElementById("previewStore").textContent = data.data.store_name || "Nama Toko";
                }
            } catch (error) {
                console.error("Error parsing store info:", error);
            }
        } else {
            console.error("Error loading store info:", xhr.status);
        }
    };
    
    xhr.onerror = function() {
        console.error("Network error loading store info");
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
            updateProgress();
        });
    }

    // Apply selection
    if (categoryApplyBtn) {
        categoryApplyBtn.addEventListener('click', function() {
            dropdownContent.classList.remove('show');
            dropdownBtn.classList.remove('active');
            updateProgress();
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
    if (!categoryOptions) {
        return;
    }
    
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
            updateProgress();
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

function updatePreviewImage(imageSrc) {
    const previewImage = document.getElementById("previewImage");
    const productMedia = previewImage.closest('.product-media');
    
    if (imageSrc) {
        previewImage.src = imageSrc;
        previewImage.style.display = 'block';
    } else {
        previewImage.src = '';
        previewImage.style.display = 'none';
    }
}

function updatePreviewCategory() {
    const categoryNames = selectedCategoryIds.map(id => {
        const category = allCategories.find(cat => cat.category_id === id);
        return category ? category.name : '';
    }).filter(name => name);
    
    const categoryText = categoryNames.length > 0 ? categoryNames.join(', ') : 'Kategori';
    document.getElementById("previewCategory").textContent = categoryText;
}

function updateProgress() {
    // Check Informasi Dasar
    const hasImage = document.getElementById("gambar").files.length > 0;
    const hasNama = document.getElementById("nama_produk").value.trim() !== "";
    const hasKategori = selectedCategoryIds.length > 0;
    const infoDasarComplete = hasImage && hasNama && hasKategori;
    
    // Check Detail Produk
    const quillText = quillEditor ? quillEditor.getText().trim() : '';
    const hasDeskripsi = quillText.length > 0;
    const detailProdukComplete = hasDeskripsi;
    
    // Check Info Penjualan
    const hasHarga = document.getElementById("harga_jual").value !== "" &&
        Number.parseInt(document.getElementById("harga_jual").value) >= 1000;
    const hasKuantitas = document.getElementById("kuantitas").value !== "" && 
        Number.parseInt(document.getElementById("kuantitas").value) >= 0;
    const infoPenjualanComplete = hasHarga && hasKuantitas;
    
    // Update preview
    updatePreviewCategory();
    
    // Check kalau kelar
    const allComplete = infoDasarComplete && detailProdukComplete && infoPenjualanComplete;
    
    // Update submit button
    const submitBtn = document.getElementById("submitFormBtn");
    if (submitBtn) {
        submitBtn.disabled = !allComplete;
        submitBtn.style.background = allComplete ? "#1ba098" : "#666";
        submitBtn.style.cursor = allComplete ? "pointer" : "not-allowed";
    }
    
    // Update progress indicators
    const progressItems = document.querySelectorAll(".progress-item");
    progressItems.forEach((item) => {
        const section = item.dataset.section;
        let isComplete = false;
        
        if (section === "informasi-dasar") {
            isComplete = infoDasarComplete;
            const statusEl = document.getElementById("status-informasi-dasar");
            if (statusEl) statusEl.textContent = isComplete ? "Lengkap" : "Belum lengkap";
        } else if (section === "detail-produk") {
            isComplete = detailProdukComplete;
            const statusEl = document.getElementById("status-detail-produk");
            if (statusEl) statusEl.textContent = isComplete ? "Lengkap" : "Belum lengkap";
        } else if (section === "info-penjualan") {
            isComplete = infoPenjualanComplete;
            const statusEl = document.getElementById("status-info-penjualan");
            if (statusEl) statusEl.textContent = isComplete ? "Lengkap" : "Belum lengkap";
        }
        
        if (isComplete) {
            item.classList.add("completed");
        } else {
            item.classList.remove("completed");
        }
    });
}

function removeImage() {
    document.getElementById("gambar").value = "";
    document.getElementById("imagePreview").innerHTML = "";
    document.getElementById("previewImage").innerHTML = '<span class="placeholder-icon">📦</span>';
    updateProgress();
}

function removeCategory(categoryId) {
    selectedCategoryIds = selectedCategoryIds.filter(id => id !== categoryId);
    updateCategoryCheckboxes();
    updateCategoryButtonText();
    updateSelectedCategoriesDisplay();
    updateHiddenInputs();
    updateProgress();
}

function goBack() {
    window.location.href = '/seller/products';
}

window.removeImage = removeImage;
window.removeCategory = removeCategory;
window.goBack = goBack;
