document.addEventListener('DOMContentLoaded', function() {
    // Toggle password visibility
    document.querySelectorAll('.toggle-password').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const targetId = btn.getAttribute('data-target');
            const input = document.getElementById(targetId);
            if (input.type === "password") {
                input.type = "text";
                btn.classList.add('active');
            } else {
                input.type = "password";
                btn.classList.remove('active');
            }
        });
    });

    // Back button
    const backBtn = document.getElementById('backBtn');
    if (backBtn) {
        backBtn.onclick = function() {
            window.location.href = '/app/view/auth/profil.php';
        };
    }

    // Modal logic
    const modal = document.getElementById('modalOverlay');
    const modalCancelBtn = document.getElementById('modalCancelBtn');
    const modalConfirmBtn = document.getElementById('modalConfirmBtn');

    function showModal() {
        modal.classList.add('active');
    }
    function hideModal() {
        modal.classList.remove('active');
    }

    if (modalCancelBtn) modalCancelBtn.onclick = hideModal;

    // Form submit
    const form = document.getElementById('changePasswordForm');
    let pendingSubmit = null;

    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            const oldPass = document.getElementById('oldPassword').value;
            const newPass = document.getElementById('newPassword').value;
            const confirmPass = document.getElementById('confirmPassword').value;
            const errorDiv = document.getElementById('passwordError');
            errorDiv.textContent = '';

            // Client-side validation
            if (!oldPass || !newPass || !confirmPass) {
                errorDiv.textContent = 'Semua field wajib diisi!';
                return;
            }
            if (newPass.length < 8 ||
                !/[A-Z]/.test(newPass) ||
                !/[a-z]/.test(newPass) ||
                !/[0-9]/.test(newPass) ||
                !/[^A-Za-z0-9]/.test(newPass)) {
                errorDiv.textContent = 'Password minimal 8 karakter, ada huruf besar, kecil, angka, dan simbol!';
                return;
            }
            if (newPass !== confirmPass) {
                errorDiv.textContent = 'Konfirmasi password tidak cocok!';
                return;
            }

            // Tampilkan modal konfirmasi
            pendingSubmit = { oldPass, newPass };
            showModal();
        });
    }

    // Modal confirm
    if (modalConfirmBtn) {
        modalConfirmBtn.onclick = function() {
            hideModal();
            if (!pendingSubmit) return;

            var xhr = new XMLHttpRequest();
            xhr.open('POST', '/app/controller/changePassword.php', true);
            xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
            xhr.onload = function() {
                try {
                    var data = JSON.parse(xhr.responseText);
                    if (data.success) {
                            showLoading();
                            setTimeout(function() {
                                hideLoading();
                                window.location.href = '/app/view/auth/profil.php';
                            }, 2000); 
                    } else {
                        document.getElementById('passwordError').textContent = data.message || 'Gagal ubah password!';
                    }
                } catch (e) {
                    document.getElementById('passwordError').textContent = 'Gagal ubah password!';
                }
            };
            xhr.onerror = function() {
                document.getElementById('passwordError').textContent = 'Gagal ubah password!';
            };
            xhr.send(
                'oldPassword=' + encodeURIComponent(pendingSubmit.oldPass) +
                '&newPassword=' + encodeURIComponent(pendingSubmit.newPass)
            );
        };
    }
});