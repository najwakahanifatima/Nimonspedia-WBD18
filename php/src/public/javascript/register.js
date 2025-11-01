document.addEventListener('DOMContentLoaded', function() {
    const registerForm = document.getElementById('registerForm');
    const submitButton = registerForm.querySelector('button[type="submit"]');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirm_password');
    const roleInput = registerForm.role;
    const nameInput = registerForm.name;
    const emailInput = registerForm.email;
    const addressInput = registerForm.address;
    
    const savedData = sessionStorage.getItem('registerData');
    if (savedData) {
        const formData = JSON.parse(savedData);
        Object.keys(formData).forEach(function(key) {
            const input = document.querySelector('#registerForm [name="' + key + '"]');
            if (input) input.value = formData[key];
        });
    }
    
    confirmPasswordInput.addEventListener('input', function() {
        if (this.value && passwordInput.value !== this.value) {
            this.setCustomValidity('Passwords do not match');
        } else {
            this.setCustomValidity('');
        }
    });

    document.querySelectorAll('.toggle-password').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const target = document.getElementById(btn.dataset.target);
            if (target.type === 'password') {
                target.type = 'text';
                btn.classList.add('active');
            } else {
                target.type = 'password';
                btn.classList.remove('active');
            }
        });
    });

    function checkFormValidity() {
        const nameValid = nameInput.value.trim().length > 0;
        const emailValid = emailInput.value.trim().length > 0;
        const passwordValid = passwordInput.value.length >= 8;
        const confirmPasswordValid = confirmPasswordInput.value === passwordInput.value && confirmPasswordInput.value.length >= 8;
        const roleValid = roleInput.value.trim().length > 0;
        const addressValid = addressInput.value.trim().length > 0;
        submitButton.disabled = !(nameValid && emailValid && passwordValid && confirmPasswordValid && roleValid && addressValid);
    }

    [nameInput, emailInput, passwordInput, confirmPasswordInput, roleInput, addressInput].forEach(input => {
        input.addEventListener('input', checkFormValidity);
        input.addEventListener('change', checkFormValidity);
    });

    // Untuk enable jika sudah terisi oleh sessionStorage
    checkFormValidity();
    
    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        
        if (password !== confirmPassword) {
                showCustomAlert('error', 'Password tidak cocok!');
            confirmPasswordInput.focus();
            return;
        }
        
        if (password.length < 8) {
                showCustomAlert('error', 'Password minimal 8 karakter!');
            passwordInput.focus();
            return;
        }

        if (roleInput.value === 'SELLER') {
            // Simpan data form ke sessionStorage
            const formData = {};
            new FormData(registerForm).forEach((value, key) => formData[key] = value);
            sessionStorage.setItem('registerData', JSON.stringify(formData));

            // Redirect ke halaman daftar toko
            window.location.href = '/register-toko';
            return;
        }
        
        const formData = new FormData(registerForm);
        
        const originalText = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = 'Registering...';
        
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/register.php', true);
        xhr.withCredentials = true;

        xhr.onload = function() {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            console.log('Response:', xhr.responseText);
            if (xhr.status === 200) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    
                    if (response.success) {
                        showLoading();
                        setTimeout(function() {
                            hideLoading();
                            window.location.href = response.redirect; 
                        }, 2000);
                    } else {
                            showCustomAlert('error', 'Kesalahan: ' + response.message);
                    }
                } catch (e) {
                    console.error('Error parsing response:', e);
                        showCustomAlert('error', 'Terjadi kesalahan. Silakan coba lagi.');
                }
            } else if (xhr.status === 400) {
                try {
                    const response = JSON.parse(xhr.responseText);
                        showCustomAlert('error', 'Kesalahan: ' + response.message);
                } catch (e) {
                        showCustomAlert('error', 'Permintaan tidak valid. Silakan periksa input Anda.');
                }
            } else if (xhr.status === 405) {
                    showCustomAlert('error', 'Metode tidak diizinkan.');
            } else {
                    showCustomAlert('error', 'Terjadi kesalahan. Silakan coba lagi.');
            }
        };
        
        xhr.onerror = function() {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            showCustomAlert('error', 'Network error. Please check your connection.');
        };
        
        xhr.ontimeout = function() {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            showCustomAlert('error', 'Request timeout. Please try again.');
        };
        
        xhr.timeout = 3000;
        
        xhr.send(formData);
    });
});