document.addEventListener('DOMContentLoaded', function() {

    // Handle Form
    const form = document.getElementById('editProfileForm');
    if (!form) return;
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('editName').value.trim();
        const address = document.getElementById('editAddress').value.trim();

        // Jika kedua field kosong, langsung redirect tanpa request
        if (!name && !address) {
            window.location.href = '/app/view/auth/profil.php';
            return;
        }

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/editProfil.php', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    alert(response.message || 'Profil berhasil diperbarui.');
                    window.location.href = '/app/view/auth/profil.php';
                    console.log('Edit Profile Response:', response);
                } catch (e) {
                    console.error('Error parsing response:', e);
                }
            }
            else {
                console.error('Server error:', xhr.statusText);
            }
        };
        xhr.onerror = function() {
            window.location.href = '/app/view/auth/profil.php';
        };
        xhr.send('name=' + encodeURIComponent(name) + '&address=' + encodeURIComponent(address));
    });
});