<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register - Nimonspedia</title>
    <link rel="stylesheet" href="../css/style.css">
    <script src="../javascript/checkAuth.js"></script>
</head>
<body>
    <div class="register-container">
        <h1>Create Account</h1>
        <form id="registerForm" method="POST" action="/app/controller/Register.php">
            <div class="form-group">
                <label for="name">Full Name</label>
                <input type="text" id="name" name="name" required>
            </div>
            
            <div class="form-group">
                <label for="email">Email Address</label>
                <input type="email" id="email" name="email" required>
            </div>
            
            <div class="form-group">
                <label for="password">Password</label>
                <input type="password" id="password" name="password" required minlength="8">
            </div>
            
            <div class="form-group">
                <label for="confirm_password">Confirm Password</label>
                <input type="password" id="confirm_password" name="confirm_password" required>
            </div>
            
            <div class="form-group">
                <label for="role">Register as</label>
                <select id="role" name="role" required>
                    <option value="">-- Select Role --</option>
                    <option value="BUYER">Buyer</option>
                    <option value="SELLER">Seller</option>
                </select>
            </div>
            
            <div class="form-group">
                <label for="address">Address</label>
                <textarea id="address" name="address" rows="3" required></textarea>
            </div>
            
            <button type="submit">Register</button>
        </form>
        
        <p class="login-link">
            Already have an account? <a href="/public/login.php">Login</a>
        </p>
    </div>
    <script>
        checkAuth({
            requireAuth: false,
            redirectIfAuth: 'auto',
            redirectIfNotAuth: null
        });
    </script>
    <script src="../javascript/register.js"></script>
</body>
</html>
