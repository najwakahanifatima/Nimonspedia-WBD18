<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daftar | Nimonspedia</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/register.css">
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/loading.css">
    <link rel="stylesheet" href="/public/css/global.css">
    <script src="/public/javascript/checkAuth.js"></script>
    <script src="/public/javascript/alert.js"></script>
    <script src="/public/javascript/loading.js"></script>
</head>
<body>
    <div class="register-bg"></div>
    
    <a href="/explore">
        <img src="/public/img/nimonspedia.svg" alt="Nimonspedia Logo" class="register-logo-outside">
    </a>
    <div class="register-outer">
        <div class="register-left">
            <img src="/public/img/tokpedBG.svg" alt="Tokped Left" class="register-bg-left">
                <h3 class="register-left-title">Jual Beli Mudah Hanya di Nimonspedia</h3>
                <p class="register-left-desc">Gabung dan rasakan kemudahan bertransaksi di Nimonspedia</p>
        </div>
        <div class="register-right">
            <div class="register-card">
                <div class="register-header-row">
                    <h1 class="register-title">Daftar Sekarang</h1>
                    <span class="register-login-link">
                        Sudah punya akun Nimonspedia? <a href="/login">Masuk</a>
                    </span>
                </div>
                <form id="registerForm" class="register-form" method="POST">
                    <div class="form-group">
                        <label for="name">Nama Lengkap</label>
                        <input type="text" id="name" name="name" required>
                    </div>
                    <div class="form-group">
                        <label for="email">Email</label>
                        <input type="text" id="email" name="email" required placeholder="Contoh: email@nimonspedia.com">
                    </div>

                    <div class="form-group">
                        <label for="password">Password</label>
                        <div class="input-password-wrapper">
                            <input type="password" id="password" name="password" required minlength="8"
                                pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$">
                            <button type="button" class="toggle-password" data-target="password" aria-label="Tampilkan Password"></button>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="confirm_password">Konfirmasi Password</label>
                        <div class="input-password-wrapper">
                            <input type="password" id="confirm_password" name="confirm_password" required>
                            <button type="button" class="toggle-password" data-target="confirm_password" aria-label="Tampilkan Password"></button>
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="role">Daftar sebagai</label>
                        <select id="role" name="role" required>
                            <option value="">-- Pilih Peran --</option>
                            <option value="BUYER">Pembeli</option>
                            <option value="SELLER">Penjual</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="address">Alamat</label>
                        <textarea id="address" name="address" rows="2" required></textarea>
                    </div>
                    <button type="submit" class="register-btn">Daftar</button>
                </form>
                <div class="register-terms">
                    Dengan mendaftar, saya menyetujui <a href="#">Syarat &amp; Ketentuan</a> serta <a href="#">Kebijakan Privasi Nimonspedia</a>.
                </div>
            </div>
        </div>

    </div>
    <script src="/public/javascript/register.js"></script>
    
</body>
</html>