<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Ganti Password | Nimonspedia</title>
    <link rel="stylesheet" href="/public/css/login.css">
    <link rel="stylesheet" href="/public/css/profil.css">
    <link rel="stylesheet" href="/public/css/register.css">
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/loading.css">
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/global.css">
    <script src="/public/javascript/changePassword.js"></script>
    <script src="/public/javascript/alert.js"></script>
    <script src="/public/javascript/loading.js"></script>
</head>
   <?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <div class="login-bg"></div>
    <div class="login-center">
        <form class="profile-card" id="changePasswordForm" autocomplete="off">
            <div class="profile-title">
                <span>Ganti Password</span>
                <img src="/public/img/left-arrow.svg" alt="Back" class="back-icon" id="backBtn">
            </div>
            <div class="profile-row">
                <label class="profile-label" for="oldPassword">Password Lama</label>
                <div class="input-password-wrapper">
                    <input type="password" class="profile-value" id="oldPassword" name="oldPassword" required>
                    <button type="button" class="toggle-password" data-target="oldPassword" aria-label="Tampilkan Password"></button>
                </div>
            </div>
            <div class="profile-row">
                <label class="profile-label" for="newPassword">Password Baru</label>
                <div class="input-password-wrapper">
                    <input type="password" class="profile-value" id="newPassword" name="newPassword" required minlength="8"
                        pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$">
                    <button type="button" class="toggle-password" data-target="newPassword" aria-label="Tampilkan Password"></button>
                </div>
            </div>
            <div class="profile-row">
                <label class="profile-label" for="confirmPassword">Konfirmasi Password Baru</label>
                <div class="input-password-wrapper">
                    <input type="password" class="profile-value" id="confirmPassword" name="confirmPassword" required>
                    <button type="button" class="toggle-password" data-target="confirmPassword" aria-label="Tampilkan Password"></button>
                </div>
            </div>
            <div id="passwordError" class="password-error"></div>
            <div class="profile-actions">
                <button type="submit" class="Change-Password">Simpan Password</button>
            </div>
        </form>
    </div>

    <!-- Confirmation Modal -->
    <div class="modal-overlay" id="modalOverlay">
        <div class="modal-card">
            <div class="modal-title">Konfirmasi</div>
            <div class="modal-content">Yakin ingin menyimpan password baru?</div>
            <div class="modal-actions">
                <button type="button" class="modal-btn" id="modalCancelBtn">Batal</button>
                <button type="button" class="modal-btn modal-btn-confirm" id="modalConfirmBtn">Ya, Simpan</button>
            </div>
        </div>
    </div>

    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['BUYER'],
            redirectIfNotAuth: '/explore',
            redirectIfAuth: 'auto',
        });
    </script>
</body>
</html>