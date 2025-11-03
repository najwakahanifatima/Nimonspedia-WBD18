<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daftar Toko | Nimonspedia</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/register-toko.css">
    <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/loading.css">
    <script src="/public/javascript/checkAuth.js"></script>
    <script src="/public/javascript/alert.js"></script>
    <script src="/public/javascript/loading.js"></script>
    <link rel="stylesheet" href="/public/css/global.css">
</head>
<body>
    <div class="register-bg"></div>
    
    <a href="/explore">
        <img src="/public/img/nimonspedia.png" alt="Nimonspedia Logo" class="register-logo-outside">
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
                    <h1 class="register-title">Daftar Toko</h1>
                    <span class="register-login-link">
                        <a href="/register">Back</a>
                    </span>
                </div>
                    <form id="registerTokoForm" class="register-toko-form" method="POST" enctype="multipart/form-data">
                        <div class="register-toko-group">
                            <label for="nama_toko">Nama Toko</label>
                            <input type="text" id="nama_toko" name="nama_toko" maxlength="100" required placeholder="Nama Toko">
                        </div>
                        <div class="register-toko-group">
                            <label for="deskripsi_toko">Deskripsi Toko</label>
                            <div id="quill-editor-toko" class="quill-editor-toko"></div>
                            <textarea id="deskripsi_toko" name="deskripsi_toko" style="display: none;" required></textarea>
                        </div>
                        <div class="register-toko-group">
                            <label for="logo_toko">Logo Toko</label>
                            <input type="file" id="logo_toko" name="logo_toko" accept="image/*" required>
                            <div class="register-toko-logo-preview" id="logoPreview"></div>
                        </div>
                        <button type="submit" class="register-toko-btn">Daftar Toko</button>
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
    <script src="https://cdn.quilljs.com/1.3.6/quill.min.js"></script>
    <script src="/public/javascript/register-toko.js"></script>
    
</body>
</html>