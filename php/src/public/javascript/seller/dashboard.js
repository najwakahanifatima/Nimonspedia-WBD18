// Initialize auth check
checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/explore',
    onSuccess: function(data) {
        loadDashboard();
    }
});

function loadDashboard() {
    Promise.all([
        loadStoreInfo(),
        loadDashboardStats()
    ]).then(() => {
        // Show content when all data is loaded
        document.getElementById('loading').style.display = 'none';
        document.getElementById('content').style.display = 'block';
    }).catch(error => {
        console.error('Dashboard loading error:', error);
        showError('Error loading dashboard: ' + error.message);
    });
}

function loadStoreInfo() {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/seller/store', true);
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        // Update store information
                        document.getElementById('storeName').textContent = data.data.store_name || 'Nama Toko';
                        document.getElementById('storeDescription').innerHTML = data.data.store_description || 'Deskripsi toko belum diatur';
                        document.getElementById('ownerName').textContent = data.data.owner_name || 'Pemilik Toko';

                        // Update store logo
                        updateStoreLogo(data.data.store_logo_path);
                        resolve(data);
                    } else {
                        console.error('Store API error:', data.message);
                        reject(new Error(data.message));
                    }
                } catch (error) {
                    console.error('Error parsing store info:', error);
                    reject(error);
                }
            } else {
                reject(new Error(`HTTP error! status: ${xhr.status}`));
            }
        };
        
        xhr.onerror = function() {
            reject(new Error('Network error loading store info'));
        };
        
        xhr.send();
    });
}

function updateStoreLogo(logoPath) {
    const logoContainer = document.getElementById('storeLogoContainer');
    
    if (logoPath && logoPath.trim() !== '') {
        const logo_path = logoPath.includes('/public/uploads/store_logo/') 
            ? logoPath 
            : `/public/uploads/store_logo/${logoPath}`;
            
        logoContainer.innerHTML = `
            <img src="${logo_path}" 
                 alt="Store Logo" 
                 class="store-logo"
                 onerror="showLogoPlaceholder()">
        `;
    } else {
        showLogoPlaceholder();
    }
}

function showLogoPlaceholder() {
    const logoContainer = document.getElementById('storeLogoContainer');
    logoContainer.innerHTML = `
        <div class="store-logo-placeholder">
            🏪
        </div>
    `;
}

function loadDashboardStats() {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', '/api/seller/store?action=dashboard', true);
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        // Update statistics with animation
                        updateStatWithAnimation('totalProducts', data.data.total_products || 0);
                        updateStatWithAnimation('pendingOrders', data.data.pending_orders || 0);
                        updateStatWithAnimation('lowStock', data.data.low_stock_products || 0);
                        updateStatWithAnimation('totalRevenue', 'Rp ' + new Intl.NumberFormat('id-ID').format(data.data.total_revenue || 0));
                        resolve(data);
                    } else {
                        console.error('Dashboard API error:', data.message);
                        reject(new Error(data.message));
                    }
                } catch (error) {
                    console.error('Error parsing dashboard stats:', error);
                    reject(error);
                }
            } else {
                reject(new Error(`HTTP error! status: ${xhr.status}`));
            }
        };
        
        xhr.onerror = function() {
            reject(new Error('Network error loading dashboard stats'));
        };
        
        xhr.send();
    });
}

function updateStatWithAnimation(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        // Add loading animation
        element.style.opacity = '0.5';
        
        setTimeout(() => {
            element.textContent = value;
            element.style.opacity = '1';
            element.style.transition = 'opacity 0.3s ease';
        }, 100);
    }
}

function showError(message) {
    const loadingElement = document.getElementById('loading');
    loadingElement.innerHTML = `
        <div style="text-align: center; color: #dc3545;">
            <p>❌ ${message}</p>
            <button onclick="loadDashboard()" style="
                margin-top: 1rem;
                padding: 0.5rem 1rem;
                background: #1ba098;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
            ">Retry</button>
        </div>
    `;
}

// Format numbers with thousands separator
function formatNumber(num) {
    return new Intl.NumberFormat('id-ID').format(num);
}

// Format currency
function formatCurrency(amount) {
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(amount);
}

document.addEventListener('DOMContentLoaded', function() {
    // Additional initialization if needed
    console.log('Dashboard page loaded');
});

window.showLogoPlaceholder = showLogoPlaceholder;
window.loadDashboard = loadDashboard;