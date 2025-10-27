<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register - Nimonspedia</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f5f5; padding: 2rem; }
        .register-container { max-width: 500px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .form-group { margin-bottom: 1rem; }
        .form-group label { display: block; margin-bottom: 0.5rem; font-weight: bold; }
        .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; }
        .form-group textarea { resize: vertical; min-height: 80px; }
        button { width: 100%; padding: 0.75rem; background: #007bff; color: white; border: none; border-radius: 4px; font-size: 1rem; cursor: pointer; }
        button:hover { background: #0056b3; }
        button:disabled { background: #6c757d; cursor: not-allowed; }
        .login-link { text-align: center; margin-top: 1rem; }
        .login-link a { color: #007bff; text-decoration: none; }
        .seller-fields { display: none; }
    </style>
    <script src="/public/javascript/checkAuth.js"></script>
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
                <small>Minimal 8 karakter</small>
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

            <!-- Seller-specific fields -->
            <div id="sellerFields" class="seller-fields">
                <div class="form-group">
                    <label for="store_name">Store Name</label>
                    <input type="text" id="store_name" name="store_name" maxlength="100">
                    <small>Maksimal 16 karakter</small>
                </div>
                
                <div class="form-group">
                    <label for="store_description">Store Description</label>
                    <textarea id="store_description" name="store_description" placeholder="Describe your store..."></textarea>
                </div>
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
        
        // Show/hide seller fields based on role selection
        document.getElementById('role').addEventListener('change', function() {
            const sellerFields = document.getElementById('sellerFields');
            const storeNameInput = document.getElementById('store_name');
            const storeDescInput = document.getElementById('store_description');
            
            if (this.value === 'SELLER') {
                sellerFields.style.display = 'block';
                storeNameInput.required = true;
                storeDescInput.required = true;
            } else {
                sellerFields.style.display = 'none';
                storeNameInput.required = false;
                storeDescInput.required = false;
                storeNameInput.value = '';
                storeDescInput.value = '';
            }
        });
    </script>
    <script src="/public/javascript/register.js"></script>
</body>
</html>