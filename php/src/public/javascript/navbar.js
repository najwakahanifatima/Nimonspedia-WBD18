document.addEventListener('DOMContentLoaded', function() {
    isAuthenticated(function(isAuth, role, user) {
        const center = document.getElementById('navbar-center');
        center.innerHTML = '';

        if (!isAuth) {
            // Guest
            center.innerHTML = `
                <a href="/app/view/auth/login.php" class="navbar-link">Login</a>
                <a href="/app/view/auth/register.php" class="navbar-link">Daftar</a>
            `;
        } else if (role === 'BUYER') {
            // Buyer
            center.innerHTML = `
                <a href="#" class="navbar-icon">
                    <img src="/public/img/cart.svg" alt="Cart" class="cart-img">
                </a>
                
                <a href="#" class="navbar-balance" id="buyer-balance" onclick="openTopupModal()">
                    Balance: Rp ${formatRupiah(user.balance || 0)}
                </a>
                <span class="navbar-divider"></span>
                <div class="navbar-dropdown">
                    <button class="navbar-user-btn">
                        <img src="/public/img/profile.svg" class="navbar-user-img" alt="Profile"> ${user.name}
                    </button>
                    <div class="navbar-dropdown-content">
                        <a href="/app/view/auth/profil.php">Profile</a>
                        <a href="#">Order History</a>
                        <a href="#">Logout</a>
                    </div>
                </div>
            `;
        } else if (role === 'SELLER') {
            // Seller
            center.innerHTML = `
                <a href="#" class="navbar-link">Produk</a>
                <a href="#" class="navbar-link">Orders</a>
                <span class="navbar-balance" id="seller-balance">
                    Balance: Rp ${formatRupiah(user.store_balance || 0)}
                </span>
                <a href="#" class="navbar-link">Logout</a>
            `;
        }
    });

    // Format rupiah
    window.formatRupiah = function(num) {
        return num.toLocaleString('id-ID');
    };

    // Dummy modal topup
    window.openTopupModal = function() {
        alert('Modal top-up balance!');
    };
});