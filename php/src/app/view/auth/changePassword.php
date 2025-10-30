<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Ganti Password | Nimonspedia</title>
    <link rel="stylesheet" href="/public/css/login.css">
    <link rel="stylesheet" href="/public/css/profil.css">
    <script src="/public/javascript/profil.js"></script>
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>
    <div class="login-bg"></div>
    <div class="login-center">
        <form class="profile-card" id="changePasswordForm">
            <div class="profile-title">
                <div>Ganti Password</div>
                <img src="/public/img/left-arrow.svg" alt="Back" class="back-icon" onclick="window.location.href='/app/view/auth/profil.php'">
            </div>
            <div class="profile-row">
                <span class="profile-label">Password Lama</span>
                <div style="position:relative;">
                    <input type="password" class="profile-value" id="oldPassword" name="oldPassword" required>
                    <span class="toggle-password" onclick="togglePassword('oldPassword')">&#128065;</span>
                </div>
            </div>
            <div class="profile-row">
                <span class="profile-label">Password Baru</span>
                <div style="position:relative;">
                    <input type="password" class="profile-value" id="newPassword" name="newPassword" required>
                    <span class="toggle-password" onclick="togglePassword('newPassword')">&#128065;</span>
                </div>
            </div>
            <div class="profile-row">
                <span class="profile-label">Konfirmasi Password Baru</span>
                <div style="position:relative;">
                    <input type="password" class="profile-value" id="confirmPassword" name="confirmPassword" required>
                    <span class="toggle-password" onclick="togglePassword('confirmPassword')">&#128065;</span>
                </div>
            </div>
            <div id="passwordError" style="color:#d32f2f; margin-bottom:12px;"></div>
            <div class="profile-actions">
                <button type="submit" class="Change-Password">Simpan Password</button>
            </div>
        </form>
    </div>
</body>
</html>