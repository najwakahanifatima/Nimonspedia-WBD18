// ============================================
// Products Management JavaScript
// ============================================

let currentPage = 1;
let currentLimit = 8;
let searchTimeout;
let currentStatus = '';
let stockEmptyOnly = false;

// ============================================
// Initialization
// ============================================

// Initialize when page loads
checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/public/guest.php',
    onSuccess: function(data) {
        setupEventListeners();
        loadCategories();
        loadProductCounts();
        loadProducts();
    }
});

// ============================================
// Event Listeners Setup
// ============================================

function setupEventListeners() {
    // Search input with debounce
    document.getElementById('searchInput').addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            currentPage = 1;
            loadProducts();
        }, 500);
    });

    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', () => {
        currentPage = 1;
        loadProducts();
    });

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
}

// ============================================
// Data Loading Functions
// ============================================

// Load Product Counts for Tabs
function loadProductCounts() {
    fetch('/api/seller/products/counts')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('count-all').textContent = data.data.all || 0;
            document.getElementById('count-active').textContent = data.data.active || 0;
            document.getElementById('count-deleted').textContent = data.data.deleted || 0;
        }
    })
    .catch(error => console.error('Error loading counts:', error));
}

// Load Categories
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
    })
    .catch(error => console.error('Error loading categories:', error));
}

// Load Products
function loadProducts() {
    const search = document.getElementById('searchInput').value;
    const category = document.getElementById('categoryFilter').value;
    const sortBy = document.getElementById('sortBy').value;

    const params = new URLSearchParams({
        page: currentPage,
        limit: currentLimit
    });

    if (search) params.append('search', search);
    if (category) params.append('category', category);
    if (currentStatus) params.append('status', currentStatus);
    if (stockEmptyOnly) params.append('stock_empty', '1');
    if (sortBy) params.append('sort', sortBy);

    // Show loading state
    document.getElementById('loading').style.display = 'block';
    document.getElementById('tableWrapper').style.display = 'none';
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('paginationSection').style.display = 'none';

    fetch(`/api/seller/products?${params}`)
    .then(response => response.json())
    .then(data => {
        document.getElementById('loading').style.display = 'none';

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
    })
    .catch(error => {
        document.getElementById('loading').style.display = 'none';
        console.error('Error:', error);
        showError('Network error');
    });
}

// ============================================
// Display Functions
// ============================================

// Display Products in Table
function displayProducts(products) {
    const tbody = document.getElementById('productsBody');
    tbody.innerHTML = '';

    products.forEach(product => {
        const row = document.createElement('tr');
        const imageHtml = product.main_image_path 
            ? `<img src="${product.main_image_path}" alt="${product.product_name}" class="product-image">`
            : `<div class="product-image-placeholder">No Image</div>`;
        
        row.innerHTML = `
            <td class="col-product">
                <div class="product-info">
                    ${imageHtml}
                    <div class="product-details">
                        <div class="product-name">${escapeHtml(product.product_name)}</div>
                        <div class="product-id">ID: ${product.product_id}</div>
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
                <button class="action-btn edit-btn" onclick="editProduct(${product.product_id})" title="Edit">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M11.5 1.5L14.5 4.5M1 15H3L12 6L9 3L1 11V15Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
                <button class="action-btn delete-btn" onclick="deleteProduct(${product.product_id})" title="Delete">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M2 4H14M6.5 7V12M9.5 7V12M3 4L4 13C4 13.5304 4.21071 14.0391 4.58579 14.4142C4.96086 14.7893 5.46957 15 6 15H10C10.5304 15 11.0391 14.7893 11.4142 14.4142C11.7893 14.0391 12 13.5304 12 13L13 4M5 4V2.5C5 2.23478 5.10536 1.98043 5.29289 1.79289C5.48043 1.60536 5.73478 1.5 6 1.5H10C10.2652 1.5 10.5196 1.60536 10.7071 1.79289C10.8946 1.98043 11 2.23478 11 2.5V4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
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

    // Show max 5 page numbers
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
    
    if (stockEmptyOnly) {
        emptyStateH3.textContent = 'Tidak ada produk dengan stok habis';
        emptyStateP.textContent = 'Semua produk Anda masih memiliki stok';
    } else if (currentStatus === 'deleted') {
        emptyStateH3.textContent = 'Belum ada produk yang dihapus';
        emptyStateP.textContent = 'Produk yang dihapus akan muncul di sini';
    } else {
        emptyStateH3.textContent = 'Belum ada produk';
        emptyStateP.textContent = 'Mulai dengan menambahkan produk pertama Anda';
    }
    
    document.getElementById('emptyState').style.display = 'block';
}

// ============================================
// Action Functions
// ============================================

// Edit Product
function editProduct(productId) {
    window.location.href = `/seller/products/edit?id=${productId}`;
}

// Delete Product
function deleteProduct(productId) {
    if (confirm('Apakah Anda yakin ingin menghapus produk ini?')) {
        fetch(`/api/seller/products/${productId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showSuccess('Produk berhasil dihapus');
                loadProducts();
                loadProductCounts(); // Refresh counts
            } else {
                showError('Error: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showError('Network error');
        });
    }
}

// ============================================
// Utility Functions
// ============================================

// Escape HTML to prevent XSS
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

// Show Success Message
function showSuccess(message) {
    alert(message); // You can replace this with a better notification system
}

// Show Error Message
function showError(message) {
    alert(message); // You can replace this with a better notification system
}

// ============================================
// Additional Styles for Stock Empty
// ============================================

// Add this CSS class dynamically if needed
const style = document.createElement('style');
style.textContent = `
    .stock-empty {
        color: #dc3545 !important;
        font-weight: 600;
    }
`;
document.head.appendChild(style);