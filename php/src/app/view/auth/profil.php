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
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profil</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <h1>Profil Pengguna</h1>
    <p>Selamat datang di halaman profil Anda!</p>
    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['BUYER', 'SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                document.body.insertAdjacentHTML('beforeend', '<p>Nama: ' + data.user.name + '</p>');
                document.body.insertAdjacentHTML('beforeend', '<p>Email: ' + data.user.email + '</p>');
                document.body.insertAdjacentHTML('beforeend', '<p>Role: ' + data.user.role + '</p>');
            }
        });
    </script>
</body>
</html>