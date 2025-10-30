<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daftar Toko | Nimonspedia</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/register.css">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <div class="register-bg"></div>
    
    <img src="/public/img/nimonspedia.svg" alt="Nimonspedia Logo" class="register-logo-outside">

    <div class="register-outer">
        <div class="register-left">
            <img src="/public/img/tokpedBG.svg" alt="Tokped Left" class="register-bg-left">
                <h3 class="register-left-title">Jual Beli Mudah Hanya di Nimonspedia</h3>
                <p class="register-left-desc">Gabung dan rasakan kemudahan bertransaksi di Nimonspedia</p>
        </div>
        <div class="register-right">
            <div class="register-card">
                <div class="register-header-row">
                    <h1 class="register-title">Daftar Toko</h1>
                    <span class="register-login-link">
                        <a href="/app/view/auth/register.php">Back</a>
                    </span>
                </div>
                <form id="registerForm" class="register-form" method="POST">
                    <div class="form-group">
                        <label for="name">Nama Toko</label>
                        <input type="text" id="name" name="name" required>
                    </div>
                    <div class="form-group">
                        <label for="email">Deskripsi Toko</label>
                        <input type="text" id="email" name="email" required placeholder="Contoh: Toko Elektronik">
                    </div>
                    <button type="submit" class="register-btn">Daftar</button>
                </form>
                <div class="register-terms">
                    Dengan mendaftar, saya menyetujui <a href="#">Syarat &amp; Ketentuan</a> serta <a href="#">Kebijakan Privasi Nimonspedia</a>.
                </div>
            </div>
        </div>

    </div>

    <script>
        checkAuth({
            requireAuth: false,
            redirectIfAuth: 'auto',
            redirectIfNotAuth: null
        });
    </script>
    <script src="/public/javascript/register.js"></script>
    
</body>
</html>