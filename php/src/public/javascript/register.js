document.addEventListener('DOMContentLoaded', function() {
    const registerForm = document.getElementById('registerForm');
    const submitButton = registerForm.querySelector('button[type="submit"]');
    
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirm_password');
    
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
    
    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;
        
        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            confirmPasswordInput.focus();
            return;
        }
        
        if (password.length < 8) {
            alert('Password must be at least 8 characters!');
            passwordInput.focus();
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
                        alert(response.message);
                        window.location.href = response.redirect;
                    } else {
                        alert('Error: ' + response.message);
                    }
                } catch (e) {
                    console.error('Error parsing response:', e);
                    alert('An error occurred. Please try again.');
                }
            } else if (xhr.status === 400) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    alert('Error: ' + response.message);
                } catch (e) {
                    alert('Bad request. Please check your input.');
                }
            } else if (xhr.status === 405) {
                alert('Method not allowed.');
            } else {
                alert('An error occurred. Please try again.');
            }
        };
        
        xhr.onerror = function() {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            alert('Network error. Please check your connection.');
        };
        
        xhr.ontimeout = function() {
            submitButton.disabled = false;
            submitButton.textContent = originalText;
            alert('Request timeout. Please try again.');
        };
        
        xhr.timeout = 3000;
        
        xhr.send(formData);
    });
});