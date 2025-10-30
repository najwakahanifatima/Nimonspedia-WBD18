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
                            balanceElem.textContent = 'Balance: Rp ' + formatRupiah(response.balance || 0);
                        }
                    } else if (role === 'SELLER') {
                        var balanceElem = document.getElementById('seller-balance');
                        if (balanceElem) {
                            balanceElem.textContent = 'Balance: Rp ' + formatRupiah(response.balance || 0);
                        }
                    }
                }
            } catch (e) {
            }
        }
    };
    xhr.send();
}

document.addEventListener('DOMContentLoaded', function() {
    isAuthenticated(function(isAuth, role, user) {
        const center = document.getElementById('navbar-center');
        center.innerHTML = '';

        if (!isAuth) {
            center.innerHTML = `
                <a href="/app/view/auth/login.php" class="navbar-link">Login</a>
                <a href="/app/view/auth/register.php" class="navbar-link">Daftar</a>
            `;
        } else if (role === 'BUYER') {
            center.innerHTML = `
                <a href="#" class="navbar-icon">
                    <img src="/public/img/cart.svg" alt="Cart" class="cart-img">
                </a>
                <a href="#" class="navbar-balance" id="buyer-balance" onclick="openTopupModal()">
                    Balance: Rp ...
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
            GetBalanceAndUpdate('BUYER');
        } else if (role === 'SELLER') {
            center.innerHTML = `
                <a href="#" class="navbar-link">Produk</a>
                <a href="#" class="navbar-link">Orders</a>
                <span class="navbar-balance" id="seller-balance">
                    Balance: Rp ...
                </span>
                <a href="#" class="navbar-link">Logout</a>
            `;
            GetBalanceAndUpdate('SELLER');
        }
    });

    window.formatRupiah = function(num) {
        return num.toLocaleString('id-ID');
    };

    window.openTopupModal = function() {
        alert('Modal top-up balance!');
    };
});