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
                        alert(response.message);
                        if (response.redirect) {
                            window.location.href = response.redirect;
                        }
                    } else {
                        alert('Error: ' + (response.message || 'Login failed'));
                    }
                } catch (e) {
                    console.error('Error parsing response:', e);
                    alert('Server response error. Please try again.');
                }
            } else if (xhr.status === 400) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    alert('Error: ' + (response.message || 'Bad request'));
                } catch (e) {
                    alert('Bad request. Please check your input.');
                }
            } else if (xhr.status === 405) {
                alert('Method not allowed.');
            } else {
                alert('An error occurred. Status: ' + xhr.status);
            }
        };
        
        xhr.onerror = function() {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
            alert('Network error. Please check your connection.');
        };
        
        xhr.ontimeout = function() {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
            alert('Request timeout. Please try again.');
        };
        
        xhr.timeout = 3000;
        xhr.send(formData);
    });
});