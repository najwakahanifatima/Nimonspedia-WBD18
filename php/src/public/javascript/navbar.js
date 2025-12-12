function GetBalanceAndUpdate(role) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/Layout/navbar.php', true);
    xhr.withCredentials = true;
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                var response = JSON.parse(xhr.responseText);
                if (response.success) {
                    if (role === 'BUYER') {
                        var balanceElem = document.getElementById('buyer-balance');
                        if (balanceElem) {
                            balanceElem.textContent = 'Balance: Rp ' + window.formatRupiah(response.balance || 0);
                        }
                        
                        // Update mobile balance juga
                        var mobileBalanceElem = document.getElementById('mobileBalanceBtn');
                        if (mobileBalanceElem) {
                            mobileBalanceElem.textContent = 'Balance: Rp ' + window.formatRupiah(response.balance || 0);
                        }
                    } else if (role === 'SELLER') {
                        var balanceElem = document.getElementById('seller-balance');
                        if (balanceElem) {
                            balanceElem.textContent = 'Balance: Rp ' + window.formatRupiah(response.balance || 0);
                        }
                        
                        // Update mobile balance untuk seller juga
                        var mobileBalanceElem = document.getElementById('mobileSellerBalance');
                        if (mobileBalanceElem) {
                            mobileBalanceElem.textContent = 'Balance: Rp ' + window.formatRupiah(response.balance || 0);
                        }
                    }
                }
            } catch (e) {
                console.error('Error parsing balance response:', e);
            }
        }
    };
    xhr.send();
}

window.GetBalanceAndUpdate = GetBalanceAndUpdate; 

function updateCartBadge() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/buyer/cart.php?action=count', true);
    xhr.withCredentials = true;
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                var response = JSON.parse(xhr.responseText);
                if (response.success) {
                    const count = response.count || 0;
                    const badge = document.getElementById('cart-badge');
                    const badgeMobile = document.getElementById('cart-badge-mobile');
                    
                    if (badge) {
                        badge.textContent = count > 99 ? '99+' : count;
                        if (count > 0) {
                            badge.classList.add('active');
                        } else {
                            badge.classList.remove('active');
                        }
                    }
                    if (badgeMobile) {
                        badgeMobile.textContent = count > 99 ? '99+' : count;
                        if (count > 0) {
                            badgeMobile.classList.add('active');
                        } else {
                            badgeMobile.classList.remove('active');
                        }
                    }
                }
            } catch (e) {
                console.error('Error parsing cart count:', e);
            }
        }
    };
    xhr.send();
}

window.updateCartBadge = updateCartBadge;

// Function untuk fetch checkout feature status
function fetchCheckoutStatus(userId, callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', `/api/node/admin/feature-access/user/${userId}/feature/CHECKOUT`, true);
    xhr.withCredentials = true;
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                var response = JSON.parse(xhr.responseText);
                console.log('Checkout status response:', response); // Debug log
                if (response.isEnabled !== undefined) {
                    callback(response.isEnabled);
                } else {
                    console.error('Unexpected response structure:', response);
                    callback(false);
                }
            } catch (e) {
                console.error('Error parsing checkout status:', e);
                callback(false);
            }
        } else {
            console.error('HTTP error fetching checkout status:', xhr.status);
            callback(false);
        }
    };
    xhr.onerror = function() {
        console.error('Network error fetching checkout status');
        callback(false);
    };
    xhr.send();
}

// Function untuk set logo URL berdasarkan role
function setLogoUrls(role) {
    const desktopLogo = document.getElementById('navbarLogo');
    const mobileLogo = document.getElementById('navbarLogoMobile');
    
    const homeUrl = role === 'SELLER' ? '/seller/dashboard' : '/explore';
    
    if (desktopLogo) {
        desktopLogo.href = homeUrl;
    }
    if (mobileLogo) {
        mobileLogo.href = homeUrl;
    }
}

// Toggle dropdown saat balance diklik (desktop)
document.addEventListener('click', function(e) {
    const balanceElem = document.getElementById('buyer-balance');
    const dropdown = document.getElementById('topupDropdown');
    if (balanceElem && dropdown) {
        if (balanceElem.contains(e.target)) {
            dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
        }
        else if (dropdown.contains(e.target)) {
            // Do nothing
        } 
        else {
            dropdown.style.display = 'none';
        }
    }
});

/// Handler tombol Confirm (desktop)
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('topup-confirm-btn')) {
        const input = e.target.closest('.topup-dropdown').querySelector('.topup-input');
        const nominal = parseInt(input.value, 10);
        
        if (isNaN(nominal) || nominal < 10000) {
            showCustomAlert('error', 'Minimal top-up Rp 10.000!');
            return;
        }
        
        if (nominal > 100000000) {
            showCustomAlert('error', 'Maksimal top-up Rp 100.000.000!');
            return;
        }

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/Layout/navbar.php', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.withCredentials = true;
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    
                    if (response.success && response.snapToken) {
                        // Open Midtrans Snap popup
                        window.snap.pay(response.snapToken, {
                            onSuccess: function(result) {
                                console.log('Payment success:', result);
                                showCustomAlert('success', 'Top-up berhasil! Saldo bertambah.');
                                
                                // Update balance immediately
                                GetBalanceAndUpdate('BUYER');
                            },
                            onPending: function(result) {
                                console.log('Payment pending:', result);
                                showCustomAlert('info', 'Pembayaran pending. Silakan selesaikan pembayaran.');
                            },
                            onError: function(result) {
                                console.error('Payment error:', result);
                                showCustomAlert('error', 'Pembayaran gagal! Silakan coba lagi.');
                            },
                            onClose: function() {
                                console.log('Payment popup closed');
                                
                                // Update balance saat popup ditutup (untuk handle pending/success)
                                setTimeout(() => {
                                    GetBalanceAndUpdate('BUYER');
                                }, 1000);
                            }
                        });
                        
                        input.value = '';
                        e.target.closest('.topup-dropdown').style.display = 'none';
                    } else {
                        showCustomAlert('error', response.message || 'Gagal membuat pembayaran!');
                    }
                } catch (err) {
                    console.error('Error:', err);
                    showCustomAlert('error', 'Terjadi kesalahan!');
                }
            } else {
                showCustomAlert('error', 'HTTP Error: ' + xhr.status);
            }
        };
        
        xhr.onerror = function() {
            showCustomAlert('error', 'Network error!');
        };

        xhr.send('amount=' + encodeURIComponent(nominal));
    }
});


document.addEventListener('DOMContentLoaded', function() {
    updateChatBadge()
    isAuthenticated(function(isAuth, role, user) {
        const center = document.getElementById('navbar-center');
        center.innerHTML = '';

        // Set logo URLs berdasarkan role
        setLogoUrls(role);

        if (!isAuth) {
            center.innerHTML = `
                <a href="/login" class="navbar-link">Login</a>
                <a href="/register" class="navbar-link">Daftar</a>
            `;
        } else if (role === 'BUYER') {
            center.innerHTML = `
                <a href="/cart" class="navbar-icon">
                    <img src="/public/img/cart.svg" alt="Cart" class="cart-img">
                    <span class="cart-badge" id="cart-badge">0</span>
                </a>
                <a href="/auctions" class="navbar-icon">
                    <img src="/public/img/auctions-logo.svg" alt="Auctions" class="auctions-img">
                </a>
                <a href="/chat" class="chat-icon">
                    <img src="/public/img/chat.png" alt="Cart" class="cart-img">
                    <span class="chat-badge" id="chat-badge" style="display:none;">0</span>
                </a>
                <span class="navbar-balance-wrapper">
                    <span class="navbar-balance" id="buyer-balance">
                        Balance: Rp ...
                    </span>
                    <div class="topup-dropdown" id="topupDropdown" >
                        <input type="number" min="1" placeholder="Nominal Topup" class="topup-input">
                        <button type="button" class="topup-confirm-btn">Confirm</button>
                    </div>
                </span>
                <span class="navbar-divider"></span>
                <div class="navbar-dropdown">
                    <button class="navbar-user-btn">
                        <img src="/public/img/profile.svg" class="navbar-user-img" alt="Profile"> ${user.name}
                    </button>
                    <div class="navbar-dropdown-content">
                        <a href="/profile">Profile</a>
                        <a href="/order-history">Order History</a>
                        <a href="/app/controller/logout.php">Logout</a>
                    </div>
                </div>
            `;
            GetBalanceAndUpdate('BUYER');
            updateCartBadge(); 
            updateChatBadge();

            // Fetch checkout status and update cart href
            fetchCheckoutStatus(user.user_id, function(enabled) {
                console.log('Checkout enabled for desktop:', enabled); // Debug log
                const cartLink = document.querySelector('.navbar-icon[href="/cart"]');
                if (cartLink) {
                    const newHref = enabled ? "/cart" : `/disabled?feature=CHECKOUT&userId=${user.user_id}`;
                    console.log('Setting desktop cart href to:', newHref); // Debug log
                    cartLink.href = newHref;
                } else {
                    console.error('Desktop cart link not found');
                }
            });
        } else if (role === 'SELLER') {
            center.innerHTML = `
                <a href="/seller/dashboard" class="navbar-link">Dashboard</a>
                
                <a href="/seller/products" class="navbar-link">Produk</a>
                
                <a href="/seller/orders" class="navbar-link">Orders</a>

                <a href="/chat" class="chat-icon">
                    <img src="/public/img/chat.png" alt="Cart" class="cart-img">
                    <span class="chat-badge" id="chat-badge" style="display:none;">0</span>
                </a>
                
                <span class="navbar-balance" id="seller-balance">
                    Balance: Rp ...
                </span>
                <span class="navbar-divider"></span>
                <a href="/app/controller/logout.php" class="navbar-link">Logout</a>
            `;
            GetBalanceAndUpdate('SELLER');
            updateChatBadge();
        }
    });

    window.formatRupiah = function(num) {
        return num.toLocaleString('id-ID');
    };
});

// Mobile hamburger menu toggle & popup topup
document.addEventListener('DOMContentLoaded', function() {
    updateChatBadge();
    const hamburgerBtn = document.getElementById('navbarHamburgerBtn');
    const mobileMenu = document.getElementById('navbarMobileMenu');
    let mobileMenuHtml = '';

    // Buat overlay popup di body jika belum ada
    let overlay = document.getElementById('topupPopupOverlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'topup-popup-overlay';
        overlay.id = 'topupPopupOverlay';
        document.body.appendChild(overlay);
    }

    // Render isi menu mobile, tapi belum ditampilkan
    isAuthenticated(function(isAuth, role, user) {
        if (!isAuth) {
            mobileMenuHtml = `
                <a href="/login" class="navbar-mobile-item">Login</a>
                <a href="/register" class="navbar-mobile-item">Daftar</a>
            `;
        } else if (role === 'BUYER') {
            mobileMenuHtml = `
                <a href="/cart" class="navbar-mobile-item">
                    Cart
                    <span class="cart-badge-mobile" id="cart-badge-mobile">0</span>
                </a>
                <a href="/auctions" class="navbar-icon">
                    <img src="/public/img/auctions-logo.svg" alt="Auctions" class="auctions-img">
                </a>
                <a href="/chat" class="navbar-mobile-item">
                    Chat
                    <span class="chat-badge-mobile" id="chat-badge-mobile" style="display:none;">0</span>
                </a>
                <span class="navbar-mobile-balance" id="mobileBalanceBtn">
                    Balance: Rp ...
                </span>
                <a href="/profile" class="navbar-mobile-item">Profile</a>
                <a href="/order-history" class="navbar-mobile-item">Order History</a>
                <a href="/app/controller/logout.php" class="navbar-mobile-item">Logout</a>
            `;
        } else if (role === 'SELLER') {
            mobileMenuHtml = `
                <a href="/seller/dashboard" class="navbar-mobile-item">Dashboard</a>
                <a href="/seller/products" class="navbar-mobile-item">Produk</a>
                <a href="/seller/orders" class="navbar-mobile-item">Orders</a>
                <a href="/chat" class="navbar-mobile-item">
                    Chat
                    <span class="chat-badge-mobile" id="chat-badge-mobile" style="display:none;">0</span>
                </a>
                <span class="navbar-mobile-balance" id="mobileSellerBalance" style="background:#f5f7fa;cursor:default;">
                    Balance: Rp ...
                </span>
                <a href="/app/controller/logout.php" class="navbar-mobile-item">Logout</a>
            `;
        }
        // Isi menu, tapi belum ditampilkan
        mobileMenu.innerHTML = mobileMenuHtml;
        mobileMenu.classList.remove('active');

        // Ambil balance dari endpoint untuk BUYER dan SELLER
        if (role === 'BUYER' || role === 'SELLER') {
            var xhr = new XMLHttpRequest();
            xhr.open('GET', '/app/controller/Layout/navbar.php', true);
            xhr.withCredentials = true;
            xhr.onload = function() {
                if (xhr.status === 200) {
                    try {
                        var response = JSON.parse(xhr.responseText);
                        if (response.success) {
                            if (role === 'BUYER') {
                                var balanceElem = document.getElementById('mobileBalanceBtn');
                                if (balanceElem) {
                                    balanceElem.textContent = 'Balance: Rp ' + formatRupiah(response.balance || 0);
                                }
                            } else if (role === 'SELLER') {
                                var balanceElem = document.getElementById('mobileSellerBalance');
                                if (balanceElem) {
                                    balanceElem.textContent = 'Balance: Rp ' + formatRupiah(response.balance || 0);
                                }
                            }
                        }
                    } catch (e) {
                        console.error('Error parsing mobile balance response:', e);
                    }
                }
            };
            xhr.send();
        }

        // Fetch checkout status and update mobile cart href for BUYER
        if (role === 'BUYER') {
            fetchCheckoutStatus(user.user_id, function(enabled) {
                console.log('Checkout enabled for mobile:', enabled); // Debug log
                const cartLink = document.querySelector('.navbar-mobile-item[href="/cart"]');
                if (cartLink) {
                    const newHref = enabled ? "/cart" : `/disabled?feature=CHECKOUT&userId=${user.user_id}`;
                    console.log('Setting mobile cart href to:', newHref); // Debug log
                    cartLink.href = newHref;
                } else {
                    console.error('Mobile cart link not found');
                }
            });
        }

        // Popup topup untuk mobile balance (hanya untuk BUYER)
        setTimeout(function() {
            const balanceBtn = document.getElementById('mobileBalanceBtn');
            if (balanceBtn && role === 'BUYER') {
                balanceBtn.onclick = function(e) {
                    e.stopPropagation();
                    overlay.innerHTML = `
                        <div class="topup-popup" style="position:relative;">
                            <button class="topup-popup-close" id="topupPopupCloseBtn">&times;</button>
                            <div class="topup-popup-title">Top Up Balance</div>
                            <input type="number" min="1" placeholder="Nominal Topup" class="topup-popup-input" id="topupPopupInput">
                            <button type="button" class="topup-popup-confirm-btn" id="topupPopupConfirmBtn">Confirm</button>
                        </div>
                    `;
                    overlay.classList.add('active');
                    document.getElementById('topupPopupCloseBtn').onclick = function() {
                        overlay.classList.remove('active');
                    };
                    document.getElementById('topupPopupConfirmBtn').onclick = function() {
                        const input = document.getElementById('topupPopupInput');
                        const nominal = parseInt(input.value, 10);
                        
                        if (isNaN(nominal) || nominal < 10000) {
                            showCustomAlert('error', 'Minimal top-up Rp 10.000!');
                            return;
                        }
                        
                        if (nominal > 100000000) {
                            showCustomAlert('error', 'Maksimal top-up Rp 100.000.000!');
                            return;
                        }
                        
                        // AJAX POST ke endpoint navbar.php 
                        const xhr = new XMLHttpRequest();
                        xhr.open('POST', '/app/controller/Layout/navbar.php', true);
                        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
                        xhr.withCredentials = true;
                        
                        xhr.onload = function() {
                            try {
                                const response = JSON.parse(xhr.responseText);
                                
                                if (response.success && response.snapToken) {
                                    overlay.classList.remove('active');
                                    
                                    // Open Midtrans Snap
                                    window.snap.pay(response.snapToken, {
                                        onSuccess: function(result) {
                                            showCustomAlert('success', 'Top-up berhasil! Saldo bertambah.');
                                            GetBalanceAndUpdate('BUYER');
                                        },
                                        onPending: function(result) {
                                            showCustomAlert('info', 'Pembayaran pending. Silakan selesaikan pembayaran.');
                                        },
                                        onError: function(result) {
                                            showCustomAlert('error', 'Pembayaran gagal! Silakan coba lagi.');
                                        },
                                        onClose: function() {
                                            console.log('Popup closed');
                                            
                                            // Update balance saat popup ditutup
                                            setTimeout(() => {
                                                GetBalanceAndUpdate('BUYER');
                                            }, 1000);
                                        }
                                    });
                                    
                                } else {
                                    showCustomAlert('error', response.message || 'Topup gagal!');
                                }
                            } catch (err) {
                                console.error('Error:', err);
                                showCustomAlert('error', 'Terjadi kesalahan!');
                            }
                            
                            input.value = '';
                        };
                        
                        xhr.onerror = function() {
                            showCustomAlert('error', 'Network error!');
                        };
                        
                        xhr.send('amount=' + encodeURIComponent(nominal));
                    };
                };
            }
        }, 200);
    });

    // Tampilkan menu saat hamburger diklik
    if (hamburgerBtn) {
        hamburgerBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            mobileMenu.classList.toggle('active');
        });
    }

    // Hide menu on click outside
    document.addEventListener('click', function(e) {
        if (mobileMenu.classList.contains('active') && !mobileMenu.contains(e.target) && e.target !== hamburgerBtn) {
            mobileMenu.classList.remove('active');
        }
        // Hide popup topup jika klik di luar
        if (overlay.classList.contains('active') && !overlay.contains(e.target)) {
            overlay.classList.remove('active');
        }
    });

    // Jika lebar layar > 700px tutup mobile menu
    window.addEventListener('resize', function() {
        const mobileMenu = document.getElementById('navbarMobileMenu');
        if (window.innerWidth > 700 && mobileMenu && mobileMenu.classList.contains('active')) {
            mobileMenu.classList.remove('active');
        }
    });
});

function updateChatBadge() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/checkAuth.php', true);
    xhr.withCredentials = true;
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                var authData = JSON.parse(xhr.responseText);
                if (authData.authenticated && authData.user) {
                    const userId = authData.user.user_id;
                    const role = authData.user.role;
                    
                    // Sekarang baru call chat unread dengan parameter lengkap
                    var chatXhr = new XMLHttpRequest();
                    var chatUrl = '/api/chat/unread_count?userId=' + userId + '&role=' + role;
                    if (role === 'SELLER') {
                        // Untuk seller, cari store_id dari user
                        chatUrl += '&storeId=' + (authData.user.store_id || '0');
                    }
                    
                    chatXhr.open('GET', chatUrl, true);
                    chatXhr.withCredentials = true;
                    
                    chatXhr.onload = function() {
                        if (chatXhr.status === 200) {
                            try {
                                var response = JSON.parse(chatXhr.responseText);
                                if (response.success) {
                                    const unread = response.unread || 0;
                                    const badgeDesktop = document.getElementById('chat-badge');
                                    const badgeMobile = document.getElementById('chat-badge-mobile');
                                    
                                    if (badgeDesktop) {
                                        badgeDesktop.textContent = unread > 99 ? '99+' : unread;
                                        badgeDesktop.style.display = unread > 0 ? 'inline-flex' : 'none';
                                    }
                                    if (badgeMobile) {
                                        badgeMobile.textContent = unread > 99 ? '99+' : unread;
                                        badgeMobile.style.display = unread > 0 ? 'inline-flex' : 'none';
                                    }
                                }
                            } catch (e) {
                                console.error('Error parsing chat unread:', e);
                            }
                        }
                    };
                    
                    chatXhr.onerror = function() {
                        console.error('Network error on chat unread');
                    };
                    
                    chatXhr.send();
                }
            } catch (e) {
                console.error('Error getting auth data:', e);
            }
        }
    };
    
    xhr.onerror = function() {
        console.error('Network error getting auth');
    };
    
    xhr.send();
}

window.updateChatBadge = updateChatBadge;