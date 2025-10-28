<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Masuk ke Nimonspedia</title>
    <link rel="stylesheet" href="../../../public/css/login.css">
</head>
<body>
    <div class="login-bg"></div>
    <div class="login-center">
        <img src="../../../public/img/nimonspedia.svg" alt="Nimonspedia Logo" class="login-logo-outside">
        <div class="login-card">
            <div class="login-header-row">
                <h1 class="login-title">Masuk ke Nimonspedia</h1>
                <a href="register.php" class="login-register">Daftar</a>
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
                <input 
                    type="password" 
                    id="password" 
                    name="password"
                    class="login-input"
                    placeholder="Password"
                    required
                    autocomplete="current-password"
                >
                <div class="login-help">
                    <a href="#" class="login-help-link">Butuh bantuan?</a>
                </div>
                <button type="submit" class="login-btn" disabled>Selanjutnya</button>
            </form>
        </div>
    </div>
    <script src="../../../public/javascript/login.js"></script>
    <script>
        const emailInput = document.getElementById('email');
        const loginBtn = document.querySelector('.login-btn');
        emailInput.addEventListener('input', function() {
            loginBtn.disabled = !emailInput.value.trim();
        });
    </script>
</body>
</html>