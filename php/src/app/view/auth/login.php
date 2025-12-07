<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Masuk | Nimonspedia</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/login.css">
    <link rel="stylesheet" href="/public/css/alert.css">
    <link rel="stylesheet" href="/public/css/loading.css">
    <link rel="stylesheet" href="/public/css/global.css">

</head>
<body>
    <div class="login-bg"></div>
    <div class="login-center">
        <a href="/explore">
            <img src="/public/img/nimonspedia.png" alt="Nimonspedia Logo" class="login-logo-outside">
        </a>
        <div class="login-card">
            <div class="login-header-row">
                <h1 class="login-title">Masuk ke Nimonspedia</h1>
                <a href="/register" class="login-register">Daftar</a>
            </div>
            <form id="loginForm" class="login-form">
                <label for="email" class="login-label">Email dan Password</label>
                <input 
                    type="text" 
                    id="email" 
                    name="email"
                    class="login-input"
                    placeholder="Email"
                    required
                    autocomplete="email"
                >

                <div class="input-password-wrapper">
                    <input 
                        type="password" 
                        id="password" 
                        name="password"
                        class="login-input"
                        placeholder="Password"
                        required
                        minlength="8"
                        pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$"
                        autocomplete="current-password"
                    >
                    <button type="button" class="toggle-password" data-target="password" aria-label="Tampilkan Password"></button>
                </div>

                <div class="login-help">
                    <a href="#" class="login-help-link">Butuh bantuan?</a>
                </div>
                <button type="submit" class="login-btn" disabled>Selanjutnya</button>
            </form>
        </div>
        
        <!-- Toggle Login Mode -->
        <div class="login-toggle">
            <p class="login-toggle-text">Login sebagai admin?</p>
            <a href="/adminlogin" class="login-toggle-btn">Admin Login</a>
        </div>
    </div>
    <div id="help-popup" class="help-popup" style="display:none;">
        <div class="help-popup-content">
        <span class="help-popup-close">&times;</span>
        <p>Silahkan hubungi <b>0812900800</b></p>
    </div>
    </div>

    <script src="/public/javascript/checkAuth.js"></script>
    <script>
        checkAuth({
            requireAuth: false,
            redirectIfAuth: 'auto',
            redirectIfNotAuth: null
        });
    </script>
    <script src="/public/javascript/alert.js" defer></script>
    <script src="/public/javascript/loading.js" defer></script>
    <script src="/public/javascript/login.js" defer></script>
</body>
</html>