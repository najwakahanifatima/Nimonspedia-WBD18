document.addEventListener('DOMContentLoaded', function() {
    const tokoForm = document.getElementById('registerTokoForm');
    const submitButton = tokoForm.querySelector('button[type="submit"]');
    const namaInput = document.getElementById('nama_toko');
    const logoInput = document.getElementById('logo_toko');
    const logoPreview = document.getElementById('logoPreview');
    
    let quillEditorToko; 
    initializeQuillEditor();

    function initializeQuillEditor() {
        quillEditorToko = new Quill('#quill-editor-toko', {
            theme: 'snow',
            placeholder: 'Deskripsi toko, produk, layanan, dll...',
            modules: {
                toolbar: [
                    ['bold', 'italic', 'underline'],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    [{ 'color': [] }],
                    ['clean']
                ]
            }
        });

        quillEditorToko.on('text-change', function() {
            const htmlContent = quillEditorToko.root.innerHTML;
            document.getElementById('deskripsi_toko').value = htmlContent;
            checkFormValidity();
        });
    }

    // Preview logo
    logoInput.addEventListener('change', function(e) {
        logoPreview.innerHTML = '';
        const file = e.target.files[0];
        if (file) {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            logoPreview.appendChild(img);
        }
        checkFormValidity();
    });

    // Validasi sudah terisi semua atau belum
    function checkFormValidity() {
        const namaValid = namaInput.value.trim().length > 0 && namaInput.value.trim().length <= 100;
        const deskripsiValid = quillEditorToko.getText().trim().length > 0; // Use Quill text
        const logoValid = logoInput.files.length > 0;
        
        submitButton.disabled = !(namaValid && deskripsiValid && logoValid);
    }

    // Add input listeners
    namaInput.addEventListener('input', checkFormValidity);

    tokoForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const userData = JSON.parse(sessionStorage.getItem('registerData') || '{}');
        // Cek jika userData ada yang kosong (sessionStorage hilang / dihapus)
        if (!userData || !userData.email || !userData.name || !userData.role || !userData.password || !userData.address) {
            showCustomAlert('error', 'Data user tidak lengkap. Silakan daftar ulang.');
            return;
        }

        if(userData.role !== 'SELLER') {
            showCustomAlert('error', 'User bukan penjual.');
            return;
        }

        const tokoData = {};
        new FormData(tokoForm).forEach((value, key) => tokoData[key] = value);

        const allData = {...userData, ...tokoData};

        const formData = new FormData();
        Object.keys(allData).forEach(key => {
            if (key === 'logo_toko') {
                if (logoInput.files[0]) {
                    formData.append('logo_toko', logoInput.files[0]);
                }
            } else {
                formData.append(key, allData[key]);
            }
        });

        submitButton.disabled = true;
        submitButton.textContent = 'Mendaftarkan...';

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/Register-toko.php', true);

        xhr.onload = function() {
            submitButton.disabled = false;
            submitButton.textContent = 'Daftar Toko';
            if (xhr.status === 200) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    if (response.success) {
                        showLoading();
                        setTimeout(function() {
                            hideLoading();
                            sessionStorage.removeItem('registerData');
                            window.location.href = response.redirect;
                        }, 2000);
                    } else {
                        showCustomAlert('error', 'Kesalahan: ' + response.message);
                    }
                } catch (e) {
                    showCustomAlert('error', 'Terjadi kesalahan. Silakan coba lagi.');
                }
            } else {
                showCustomAlert('error', 'Gagal mendaftarkan toko. Silakan coba lagi.');
            }
        };

        xhr.onerror = function() {
            submitButton.disabled = false;
            submitButton.textContent = 'Daftar Toko';
            showCustomAlert('error', 'Kesalahan jaringan. Silakan coba lagi.');
        };

        xhr.send(formData);
    });
});