<style>
    .navbar { 
        background: #333; 
        color: white; 
        padding: 1rem; 
        display: flex; 
        justify-content: space-between; 
        align-items: center; 
    }
    .navbar a { 
        color: white; 
        text-decoration: none; 
        margin: 0 1rem; 
        transition: opacity 0.2s;
    }
    .navbar a:hover {
        opacity: 0.8;
    }
    .navbar strong {
        font-weight: bold;
    }
    #storeBalance {
        margin-right: 1rem;
        color: #28a745;
        font-weight: 500;
    }
</style>

<nav class="navbar">
    <div>
        <a href="/seller/dashboard"><strong>🏪 Nimonspedia Seller</strong></a>
        <a href="/seller/dashboard">Dashboard</a>
        <a href="/seller/products">Produk</a>
        <a href="/seller/orders">Orders</a>
    </div>
    <div>
        <span id="storeBalance">Balance: Loading...</span>
        <a href="/public/guest.php" onclick="logout()">Logout</a>
    </div>
</nav>

<script>
// Function untuk load balance di navbar
function loadNavbarBalance() {
    fetch('/api/seller/store?action=dashboard')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('storeBalance').textContent = 'Balance: Rp ' + new Intl.NumberFormat('id-ID').format(data.data.current_balance);
        } else {
            document.getElementById('storeBalance').textContent = 'Balance: Error';
        }
    })
    .catch(error => {
        console.error('Error loading navbar balance:', error);
        document.getElementById('storeBalance').textContent = 'Balance: Error';
    });
}

// Auto load balance ketika navbar di-load
document.addEventListener('DOMContentLoaded', function() {
    loadNavbarBalance();
});

// Function logout yang bisa dipanggil dari semua halaman
function logout() {
    fetch('/app/controller/logout.php', { method: 'POST' })
    .finally(() => {
        window.location.href = '/public/guest.php';
    });
}

// Expose function ke global scope supaya bisa dipanggil dari halaman lain
window.loadNavbarBalance = loadNavbarBalance;
</script>