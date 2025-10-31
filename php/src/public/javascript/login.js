document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    const submitButton = loginForm.querySelector('button[type="submit"]');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const loginBtn = document.querySelector('.login-btn');
    const helpLink = document.querySelector('.login-help-link');
    const helpPopup = document.getElementById('help-popup');
    const helpClose = document.querySelector('.help-popup-close');

    function checkLoginValidity() {
        const emailValid = emailInput.value.trim().length > 0;
        const passwordValid = passwordInput && passwordInput.value.trim().length > 0;
        loginBtn.disabled = !(emailValid && passwordValid);
    }

    emailInput.addEventListener('input', checkLoginValidity);
    passwordInput.addEventListener('input', checkLoginValidity);
    



    if (helpLink && helpPopup) {
        helpLink.addEventListener('click', function (e) {
            e.preventDefault();
            helpPopup.style.display = 'flex';
        });
    }
    if (helpClose && helpPopup) {
        helpClose.addEventListener('click', function () {
            helpPopup.style.display = 'none';
        });
    }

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

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(loginForm);
        const originalText = submitButton ? submitButton.textContent : '';
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Logging in...';
        }
        
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/login.php', true);
        xhr.withCredentials = true;

        xhr.onload = function() {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
            
            if (xhr.status === 200) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    
                    if (response.success) {
                        if (response.redirect) {
                        showLoading();
                        setTimeout(function() {
                            hideLoading();
                            window.location.href = response.redirect; 
                        }, 2000); 
                        }
                    } else {
                        showCustomAlert('error', response.message || 'Login gagal');
                    }
                } catch (e) {
                    console.error('Error parsing response:', e);
                    showCustomAlert('error', 'Terjadi kesalahan pada server. Silakan coba lagi.');
                }
            } else if (xhr.status === 400) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    showCustomAlert('error', response.message || 'Permintaan tidak valid');
                } catch (e) {
                    showCustomAlert('error', 'Permintaan tidak valid. Silakan periksa input Anda.');
                }
            } else if (xhr.status === 405) {
                showCustomAlert('error', 'Metode tidak diizinkan.');
            } else {
                showCustomAlert('error', 'Terjadi kesalahan. Status: ' + xhr.status);
            }
        };
        
        xhr.onerror = function() {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
            showCustomAlert('error', 'Kesalahan jaringan. Silakan periksa koneksi Anda.');
        };
        
        xhr.ontimeout = function() {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
            showCustomAlert('error', 'Waktu permintaan habis. Silakan coba lagi.');
        };
        
        xhr.timeout = 3000;
        xhr.send(formData);
    });
});