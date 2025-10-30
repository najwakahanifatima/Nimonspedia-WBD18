<?php
// Seller routes
case '/seller/dashboard':
    require __DIR__ . '/app/view/seller/dashboard.php';
    break;
case '/seller/products':
    require __DIR__ . '/app/view/seller/products.php';
    break;
case '/seller/products/add':
    require __DIR__ . '/app/view/seller/add-product.php';
    break;
case '/seller/products/edit':
    require __DIR__ . '/app/view/seller/edit-product.php';
    break;
case '/seller/orders':
    require __DIR__ . '/app/view/seller/orders.php';
    break;
case '/seller/store':
    require __DIR__ . '/app/view/seller/store.php';
    break;
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profil | Nimonspedia</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/login.css">
    <link rel="stylesheet" href="/public/css/profil.css">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>
    <div class="login-bg"></div>
    <div class="login-center">
        <div class="profile-card">
            <div class="profile-title">Profil</div>
            <div class="profile-row">
                <span class="profile-label">Nama</span>
                <span class="profile-value" id="profileName">...</span>
            </div>
            <div class="profile-row">
                <span class="profile-label">Email</span>
                <span class="profile-value" id="profileEmail">...</span>
            </div>
            <div class="profile-row">
                <span class="profile-label">Alamat</span>
                <span class="profile-value" id="profileAddress">...</span>
            </div>

            <div class="profile-actions">
                <button class="Edit-Profile" onclick="window.location.href='/app/view/auth/editProfil.php'">Edit Profil</button>
                <button class="Change-Password" onclick="window.location.href='/app/view/auth/changePassword.php'">Ganti Password</button>
            </div>
        </div>
    </div>
    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['BUYER', 'SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                document.getElementById('profileName').textContent = data.user.name;
                document.getElementById('profileEmail').textContent = data.user.email;
                document.getElementById('profileAddress').textContent = data.user.address || '-';
            
            }
        });
    </script>
</body>
</html>