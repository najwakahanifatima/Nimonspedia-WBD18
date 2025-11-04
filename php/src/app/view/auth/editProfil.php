<!DOCTYPE html>
<html lang="id">
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Profil | Nimonspedia</title>
    <link rel="stylesheet" href="/public/css/login.css">
    <link rel="stylesheet" href="/public/css/profil.css">
    <link rel="stylesheet" href="/public/css/alert.css">
    <script src="/public/javascript/editProfil.js"></script>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/global.css">
    <script src="/public/javascript/alert.js"></script>
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <div class="login-bg"></div>
    <div class="login-center">
        <form class="profile-card" id="editProfileForm">
            <div class="profile-title">
                <div>Edit Profil</div>
                <img src="/public/img/left-arrow.svg" alt="Back" class="back-icon" onclick="window.location.href='/profile'">
            </div>
            <div class="profile-row">
                <span class="profile-label">Nama</span>
                <input type="text" class="profile-value" id="editName" name="name">
            </div>
            <div class="profile-row">
                <span class="profile-label">Email</span>
                <input type="email" class="profile-value" id="editEmail" name="email" readonly>
            </div>
            <div class="profile-row">
                <span class="profile-label">Alamat</span>
                <input type="text" class="profile-value" id="editAddress" name="address">
            </div>
            <div class="profile-actions">
                <button type="submit" class="Edit-Profile">Simpan Perubahan</button>
            </div>
        </form>
    </div>

<script src="/public/javascript/checkAuth.js"></script>
<script>
checkAuth({
    requireAuth: true,
    allowedRoles: ['BUYER'],
    redirectIfNotAuth: '/explore',
    onSuccess: function(data) {
        document.getElementById('editEmail').value = data.user.email;
        document.getElementById('editAddress').value = data.user.address || '';
    }
});
</script>
</body>
</html>