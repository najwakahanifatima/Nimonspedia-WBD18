let currentPage = 1;
let currentLimit = 8;
let searchTimeout;
let currentStatus = '';
let stockEmptyOnly = false;
let selectedCategories = []; 
let allCategories = []; 

// Initialize when page loads
checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/explore',
    onSuccess: function(data) {
        setupEventListeners();
        loadCategories();
        loadProductCounts();
        loadProducts();
    }
});

function setupEventListeners() {
    // Search input with debounce
    document.getElementById('searchInput').addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            currentPage = 1;
            loadProducts();
        }, 500);
    });

    setupCategoryDropdown();

    // Sort dropdown
    document.getElementById('sortBy').addEventListener('change', () => {
        currentPage = 1;
        loadProducts();
    });

    // Stock empty filter toggle
    document.getElementById('stockEmptyFilter').addEventListener('click', function() {
        stockEmptyOnly = !stockEmptyOnly;
        this.style.backgroundColor = stockEmptyOnly ? '#1ba098' : 'white';
        this.style.color = stockEmptyOnly ? 'white' : '#333';
        this.textContent = stockEmptyOnly ? 'Stok Habis ✓' : 'Stok Habis';
        currentPage = 1;
        loadProducts();
    });

    // Limit select
    document.getElementById('limitSelect').addEventListener('change', function() {
        currentLimit = parseInt(this.value);
        currentPage = 1;
        loadProducts();
    });

    // Status Tab Listeners
    document.querySelectorAll('.tab-item').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentStatus = this.dataset.status;
            currentPage = 1;
            loadProducts();
        });
    });

    document.addEventListener('click', function(e) {
        const dropdown = document.getElementById('categoryDropdown');
        if (dropdown && !dropdown.contains(e.target)) {
            const dropdownContent = document.getElementById('categoryDropdownContent');
            const dropdownBtn = document.getElementById('categoryDropdownBtn');
            if (dropdownContent) dropdownContent.classList.remove('show');
            if (dropdownBtn) dropdownBtn.classList.remove('active');
        }
    });
}

function setupCategoryDropdown() {
    const dropdownBtn = document.getElementById('categoryDropdownBtn');
    const dropdownContent = document.getElementById('categoryDropdownContent');
    const categorySearchInput = document.getElementById('categorySearchInput');
    const categoryClearBtn = document.getElementById('categoryClearBtn');
    const categoryApplyBtn = document.getElementById('categoryApplyBtn');

    if (!dropdownBtn || !dropdownContent) {
        console.warn('Category dropdown elements not found');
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
            selectedCategories = [];
            updateCategoryCheckboxes();
            updateCategoryButtonText();
        });
    }

    // Apply filter
    if (categoryApplyBtn) {
        categoryApplyBtn.addEventListener('click', function() {
            dropdownContent.classList.remove('show');
            dropdownBtn.classList.remove('active');
            currentPage = 1;
            loadProducts();
        });
    }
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

function renderCategoryOptions(categories) {
    const categoryOptions = document.getElementById('categoryOptions');
    if (!categoryOptions) {
        console.warn('categoryOptions element not found');
        return;
    }
    
    categoryOptions.innerHTML = '';

    categories.forEach(category => {
        const option = document.createElement('div');
        option.className = 'category-option';
        option.innerHTML = `
            <input type="checkbox" id="cat-${category.category_id}" value="${category.name}" ${selectedCategories.includes(category.name) ? 'checked' : ''}>
            <label for="cat-${category.category_id}">${category.name}</label>
        `;

        const checkbox = option.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', function() {
            if (this.checked) {
                if (!selectedCategories.includes(this.value)) {
                    selectedCategories.push(this.value);
                }
            } else {
                selectedCategories = selectedCategories.filter(cat => cat !== this.value);
            }
            updateCategoryButtonText();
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
    
    if (selectedCategories.length === 0) {
        buttonText.innerHTML = 'Kategori';
    } else if (selectedCategories.length === 1) {
        buttonText.innerHTML = selectedCategories[0];
    } else {
        buttonText.innerHTML = `${selectedCategories.length} Kategori <span class="category-selected-badge">${selectedCategories.length}</span>`;
    }
}

function updateCategoryCheckboxes() {
    document.querySelectorAll('#categoryOptions input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = selectedCategories.includes(checkbox.value);
    });
}

function loadProducts() {
    const search = document.getElementById('searchInput').value;
    const sortBy = document.getElementById('sortBy').value;

    const params = new URLSearchParams({
        page: currentPage,
        limit: currentLimit
    });

    if (search) params.append('search', search);
    
    if (selectedCategories.length > 0) {
        params.append('category', selectedCategories.join(','));
    }
    
    if (currentStatus) params.append('status', currentStatus);
    if (stockEmptyOnly) params.append('stock_empty', '1');
    if (sortBy) params.append('sort', sortBy);

    // Show loading state
    document.getElementById('loading').style.display = 'block';
    document.getElementById('tableWrapper').style.display = 'none';
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('paginationSection').style.display = 'none';

    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/api/seller/products?${params}`, true);
    
    xhr.onload = function() {
        document.getElementById('loading').style.display = 'none';
        
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    if (data.data.length === 0) {
                        showEmptyState();
                    } else {
                        displayProducts(data.data);
                        displayPagination(data.pagination);
                        document.getElementById('tableWrapper').style.display = 'block';
                        document.getElementById('paginationSection').style.display = 'flex';
                    }
                } else {
                    showError('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error parsing response:', error);
                showError('Network error');
            }
        } else {
            showError('HTTP Error: ' + xhr.status);
        }
    };
    
    xhr.onerror = function() {
        document.getElementById('loading').style.display = 'none';
        console.error('Network error');
        showError('Network error');
    };
    
    xhr.send();
}

// Load Product Counts for Tabs
function loadProductCounts() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/seller/products/counts', true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    document.getElementById('count-all').textContent = data.data.all || 0;
                    document.getElementById('count-active').textContent = data.data.active || 0;
                    document.getElementById('count-deleted').textContent = data.data.deleted || 0;
                }
            } catch (error) {
                console.error('Error parsing counts:', error);
            }
        } else {
            console.error('Error loading counts:', xhr.status);
        }
    };
    
    xhr.onerror = function() {
        console.error('Network error loading counts');
    };
    
    xhr.send();
}

function displayProducts(products) {
    const tbody = document.getElementById('productsBody');
    tbody.innerHTML = '';

    products.forEach(product => {
        const row = document.createElement('tr');
        
        // apakah produk sedang dlm lelang
        const isInAuction = product.auction_status === 'active' || product.auction_status === 'scheduled';
        
        // Product info dengan badge lelang
        const imageHtml = product.main_image_path 
            ? `<img src="${product.main_image_path}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">`
            : `<div style="width: 50px; height: 50px; background: #eee; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 12px;">No Image</div>`;
        
        const auctionBadge = isInAuction 
        ? `<span class="auction-badge ${product.auction_status === 'active' ? 'auction-live' : 'auction-scheduled'}">
            ${product.auction_status === 'active' 
                ? '<svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4" fill="currentColor"/></svg> Dalam Lelang' 
                : 'Dalam Lelang'}
            </span>` 
        : '';
        
        row.innerHTML = `
            <td class="col-product">
                <div class="product-info">
                    ${imageHtml}
                    <div class="product-details">
                        <div class="product-name">
                            ${product.product_name}
                            ${auctionBadge}
                        </div>
                        <div class="product-category">${product.categories || 'Uncategorized'}</div>
                    </div>
                </div>
            </td>
            <td class="col-stock">
                <span class="stock-value ${product.stock === 0 ? 'stock-empty' : ''}">${product.stock}</span>
            </td>
            <td class="col-price">
                <span class="price-value">Rp${new Intl.NumberFormat('id-ID').format(product.price)}</span>
            </td>
            <td class="col-actions">
            ${isInAuction 
                ? `
                    <button class="action-btn view-auction-btn" onclick="viewAuction(${product.auction_id})" title="Lihat Lelang">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 3C4.5 3 1.73 5.11 1 8c.73 2.89 3.5 5 7 5s6.27-2.11 7-5c-.73-2.89-3.5-5-7-5z" stroke="currentColor" stroke-width="1.5"/>
                            <circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.5"/>
                        </svg>
                    </button>
                    
                    <button class="action-btn delete-btn" onclick="cancelAuction(${product.auction_id}, ${product.product_id})" title="Cancel Lelang">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4l8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </button>
                `
                : `
                    <button class="action-btn edit-btn" onclick="editProduct(${product.product_id})" title="Edit">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M11.333 2A2.827 2.827 0 0 1 14 4.667L5.5 13.167l-4.167.833.833-4.167L11.333 2Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteProduct(${product.product_id})" title="Hapus">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M2 4h12M5.333 4V2.667a1.333 1.333 0 0 1 1.334-1.334h2.666a1.333 1.333 0 0 1 1.334 1.334V4m2 0v9.333a1.333 1.333 0 0 1-1.334 1.334H4.667a1.333 1.333 0 0 1-1.334-1.334V4h9.334Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                    <button class="action-btn auction-btn" onclick="startAuction(${product.product_id})" title="Jadikan Lelang">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </button>
                `
            }
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Display Pagination
function displayPagination(pagination) {
    document.getElementById('totalRows').textContent = pagination.total_items || 0;
    const pageNumbers = document.getElementById('pageNumbers');
    pageNumbers.innerHTML = '';

    const startPage = Math.max(1, pagination.current_page - 2);
    const endPage = Math.min(pagination.total_pages, startPage + 4);

    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = `page-btn ${i === pagination.current_page ? 'active' : ''}`;
        pageBtn.onclick = () => {
            currentPage = i;
            loadProducts();
        };
        pageNumbers.appendChild(pageBtn);
    }

    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    prevBtn.disabled = pagination.current_page <= 1;
    nextBtn.disabled = pagination.current_page >= pagination.total_pages;

    prevBtn.onclick = () => {
        if (pagination.current_page > 1) {
            currentPage = pagination.current_page - 1;
            loadProducts();
        }
    };

    nextBtn.onclick = () => {
        if (pagination.current_page < pagination.total_pages) {
            currentPage = pagination.current_page + 1;
            loadProducts();
        }
    };
}

// Show Empty State
function showEmptyState() {
    const emptyStateH3 = document.querySelector('#emptyState h3');
    const emptyStateP = document.querySelector('#emptyState p');
    const addButton = document.querySelector('#emptyState .btn-primary');
    
    if (stockEmptyOnly) {
        emptyStateH3.textContent = 'Tidak ada produk dengan stok habis';
        emptyStateP.textContent = 'Semua produk Anda masih memiliki stok';
        if (addButton) addButton.style.display = 'none';
    } else if (currentStatus === 'deleted') {
        emptyStateH3.textContent = 'Belum ada produk yang dihapus';
        emptyStateP.textContent = 'Produk yang dihapus akan muncul di sini';
        if (addButton) addButton.style.display = 'none';
    } else {
        emptyStateH3.textContent = 'Belum ada produk';
        emptyStateP.textContent = 'Mulai dengan menambahkan produk pertama Anda';
        if (addButton) addButton.style.display = 'inline-block';
    }
    
    document.getElementById('emptyState').style.display = 'block';
}

function editProduct(productId) {
    window.location.href = `/seller/products/edit?id=${productId}`;
}

function deleteProduct(productId) {
    if (confirm('Apakah Anda yakin ingin menghapus produk ini?')) {
        const xhr = new XMLHttpRequest();
        xhr.open('DELETE', `/api/seller/products/${productId}`, true);
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        showSuccess('Produk berhasil dihapus');
                        loadProducts();
                        loadProductCounts(); // Refresh counts
                    } else {
                        showError('Error: ' + data.message);
                    }
                } catch (error) {
                    console.error('Error parsing response:', error);
                    showError('Network error');
                }
            } else {
                showError('HTTP Error: ' + xhr.status);
            }
        };
        
        xhr.onerror = function() {
            console.error('Network error');
            showError('Network error');
        };
        
        xhr.send();
    }
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

function showSuccess(message) {
    showCustomAlert('success', message); 
}

function showError(message) {
    showCustomAlert('error', message); 
}

// Add stock-empty styling
const style = document.createElement('style');
style.textContent = `
    .stock-empty {
        color: #dc3545 !important;
        font-weight: 600;
    }
`;
document.head.appendChild(style);

// Function untuk mulai auction
function startAuction(productId) {
    // Fetch product detail
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/api/seller/products/${productId}`, true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    showAuctionModal(data.data);
                } else {
                    showError('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error:', error);
                showError('Network error');
            }
        } else {
            showError('HTTP Error: ' + xhr.status);
        }
    };
    
    xhr.onerror = function() {
        showError('Network error');
    };
    
    xhr.send();
}

// Function untuk view auction
function viewAuction(auctionId) {
    // Langsung redirect ke auction detail page
    window.location.href = `/auctions/${auctionId}`;
}

// Function untuk cancel/stop auction
function cancelAuction(auctionId, productId) {
    if (!confirm('Apakah Anda yakin ingin membatalkan lelang ini?')) {
        return;
    }

    const xhr = new XMLHttpRequest();
    
    xhr.open('GET', `/api/buyer/auctions/${auctionId}`, true);
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    const hasBids = data.data.bid_count > 0;
                    
                    if (hasBids) {
                        if (confirm('Lelang ini sudah memiliki bid. Lelang akan dihentikan dan pemenang akan ditentukan. Lanjutkan?')) {
                            stopAuction(auctionId);
                        }
                    } else {
                        executeCancelAuction(auctionId);
                    }
                }
            } catch (error) {
                console.error('Error:', error);
                showError('Failed to check auction status');
            }
        }
    };
    
    xhr.onerror = function() {
        showError('Network error');
    };
    
    xhr.send();
}

// Helper function to execute cancel
function executeCancelAuction(auctionId) {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/seller/auctions/${auctionId}/cancel`, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    showSuccess('Lelang berhasil dibatalkan!');
                    loadProducts(); 
                    loadProductCounts(); 
                } else {
                    showError('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error:', error);
                showError('Network error');
            }
        } else {
            showError('HTTP Error: ' + xhr.status);
        }
    };
    
    xhr.onerror = function() {
        showError('Network error');
    };
    
    xhr.send();
}

// Helper function to stop auction
function stopAuction(auctionId) {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/seller/auctions/${auctionId}/stop`, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    showSuccess('Lelang berhasil dihentikan! Order dibuat untuk pemenang.');
                    loadProducts(); 
                    loadProductCounts(); 
                } else {
                    showError('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error:', error);
                showError('Network error');
            }
        } else {
            showError('HTTP Error: ' + xhr.status);
        }
    };
    
    xhr.onerror = function() {
        showError('Network error');
    };
    
    xhr.send();
}

// Make function global
window.cancelAuction = cancelAuction;

// Function untuk show modal create auction
function showAuctionModal(product) {
    const modal = document.createElement('div');
    modal.className = 'auction-modal';
    modal.id = 'auctionModal';
    
    // Get current datetime untuk min value
    const now = new Date();
    const minDateTime = now.toISOString().slice(0, 16);
    
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeAuctionModal()"></div>
        <div class="modal-content-large">
            <button class="modal-close-btn" onclick="closeAuctionModal()" type="button">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
            
            <div class="modal-header">
                <h2>Buat Lelang</h2>
                <p class="modal-subtitle">Produk: <strong>${product.product_name}</strong></p>
            </div>
            
            <div class="modal-body">
                <form id="auctionForm">
                    <input type="hidden" name="product_id" value="${product.product_id}">
                    
                    <div class="form-group">
                        <label for="start_time" class="form-label">
                            Waktu Mulai Lelang
                        </label>
                        <input 
                            type="datetime-local" 
                            id="start_time" 
                            name="start_time" 
                            min="${minDateTime}" 
                            class="form-input"
                            required
                        >
                        <small class="form-hint">Minimal waktu sekarang</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="quantity" class="form-label">
                            Kuantitas yang Dilelang
                        </label>
                        <input 
                            type="number" 
                            id="quantity" 
                            name="quantity" 
                            min="1" 
                            max="${product.stock}" 
                            value="1" 
                            class="form-input"
                            required
                        >
                        <small class="form-hint">Stok tersedia: ${product.stock}</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="starting_price" class="form-label">
                            Starting Price
                        </label>
                        <div class="input-group">
                            <span class="input-prefix">Rp</span>
                            <input 
                                type="number" 
                                id="starting_price" 
                                name="starting_price" 
                                min="1000" 
                                placeholder="10.000"
                                class="form-input-with-prefix"
                                required
                            >
                        </div>
                        <small class="form-hint">Minimal Rp 1.000</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="min_increment" class="form-label">
                            Minimum Increment
                        </label>
                        <div class="input-group">
                            <span class="input-prefix">Rp</span>
                            <input 
                                type="number" 
                                id="min_increment" 
                                name="min_increment" 
                                min="1000" 
                                value="1000" 
                                placeholder="1.000"
                                class="form-input-with-prefix"
                                required
                            >
                        </div>
                        <small class="form-hint">Minimal kenaikan bid per lelang</small>
                    </div>
                    
                    <div class="modal-actions">
                        <button type="button" class="btn-cancel" onclick="closeAuctionModal()">
                            Batal
                        </button>
                        <button type="submit" class="btn-submit">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2"/>
                            </svg>
                            Buat Lelang
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Prevent body scroll when modal open
    document.body.style.overflow = 'hidden';
    
    // Store handler for cleanup
    modal.dataset.escHandler = 'true';
    
    // Add event listener untuk form submission
    document.getElementById('auctionForm').addEventListener('submit', handleAuctionSubmit);
}

// Function untuk handle auction form submit
function handleAuctionSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Membuat Lelang...';
    
    const data = {};
    formData.forEach((value, key) => {
        data[key] = value;
    });
    
    console.log('Sending auction data:', data); 
    
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/seller/auctions', true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    
    xhr.onload = function() {
        if (xhr.status === 200 || xhr.status === 201) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    showSuccess('Lelang berhasil dibuat!');
                    closeAuctionModal();
                    loadProducts();
                } else {
                    showError('Error: ' + data.message);
                }
            } catch (error) {
                console.error('Error:', error);
                showError('Network error');
            }
        } else {
            try {
                const errorData = JSON.parse(xhr.responseText);
                showError('Error: ' + (errorData.message || xhr.statusText));
            } catch (e) {
                showError('HTTP Error: ' + xhr.status);
            }
        }
        
        submitBtn.disabled = false;
        submitBtn.textContent = 'Buat Lelang';
    };
    
    xhr.onerror = function() {
        showError('Network error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Buat Lelang';
    };
    
    xhr.send(JSON.stringify(data));
}

// Function untuk close modal
function closeAuctionModal() {
    const modal = document.getElementById('auctionModal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = ''; 
    }
}

// Make functions global
window.startAuction = startAuction;
window.viewAuction = viewAuction;
window.closeAuctionModal = closeAuctionModal;