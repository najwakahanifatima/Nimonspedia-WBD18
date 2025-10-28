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
            redirectIfNotAuth: '/app/view/guest.php',
            onSuccess: function(data) {
                document.body.insertAdjacentHTML('beforeend', '<p>Nama: ' + data.user.name + '</p>');
                document.body.insertAdjacentHTML('beforeend', '<p>Email: ' + data.user.email + '</p>');
                document.body.insertAdjacentHTML('beforeend', '<p>Role: ' + data.user.role + '</p>');
            }
        });
    </script>
</body>
</html>