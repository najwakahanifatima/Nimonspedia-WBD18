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

// Toggle dropdown saat balance diklik
document.addEventListener('click', function(e) {
    const balanceElem = document.getElementById('buyer-balance');
    const dropdown = document.getElementById('topupDropdown');
    if (balanceElem && dropdown) {
        if (balanceElem.contains(e.target)) {
            dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
        }
        else if (dropdown.contains(e.target)) {
        } 
        else {
            dropdown.style.display = 'none';
        }
    }
});

// Handler tombol Confirm
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('topup-confirm-btn')) {
        const input = e.target.closest('.topup-dropdown').querySelector('.topup-input');
        const nominal = parseInt(input.value, 10);
        if (isNaN(nominal) || nominal < 1) {
            alert('Masukkan nominal topup yang valid!');
            return;
        }

        // POST endpoint navbar.php
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/Layout/navbar.php', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.withCredentials = true;
        xhr.onload = function() {
            try {
                const response = JSON.parse(xhr.responseText);
                if (response.success) {
                    // Update balance di navbar
                    var balanceElem = document.getElementById('buyer-balance');
                    if (balanceElem) {
                        balanceElem.textContent = 'Balance: Rp ' + window.formatRupiah(response.balance || 0);
                    }
                    alert('Topup berhasil!');
                } else {
                    alert(response.message || 'Topup gagal!');
                }
            } catch (err) {
                alert('Topup gagal!');
            }
            input.value = '';
            e.target.closest('.topup-dropdown').style.display = 'none';
        };
        xhr.onerror = function() {
            alert('Network error!');
        };
        xhr.send('amount=' + encodeURIComponent(nominal));
    }
});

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
});