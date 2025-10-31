// Image upload handler
const imageUploadArea = document.getElementById("imageUploadArea")
const imageInput = document.getElementById("gambar")
const imagePreview = document.getElementById("imagePreview")

let quillEditor;

checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/explore',
    onSuccess: function(data) {
        initializeQuillEditor();
        loadCategories();
        loadStoreInfo();
        updateProgress();
    }
});

function initializeQuillEditor() {
    quillEditor = new Quill('#quill-editor', {
        theme: 'snow',
        placeholder: 'Masukan kata kunci terkait manfaat, fitur, merek, dan deskripsi produk...',
        modules: {
            toolbar: [
                [{ 'header': [1, 2, 3, false] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                [{ 'color': [] }, { 'background': [] }],
                [{ 'align': [] }],
                ['link'],
                ['clean']
            ]
        }
    });

    // Update hidden textarea when content changes
    quillEditor.on('text-change', function() {
        const htmlContent = quillEditor.root.innerHTML;
        const textContent = quillEditor.getText();
        
        // Update hidden textarea
        document.getElementById('deskripsi').value = htmlContent;
        
        // Update character count (using text length, not HTML)
        const charCount = textContent.trim().length;
        document.getElementById('deskripsiCount').textContent = charCount;
        
        // Check if exceeds limit
        if (charCount > 2000) {
            document.querySelector('.form-hint').style.color = '#dc3545';
        } else {
            document.querySelector('.form-hint').style.color = '#999';
        }
        
        updateProgress();
    });
}


imageUploadArea.addEventListener("click", () => imageInput.click())

imageInput.addEventListener("change", function (e) {
    const file = e.target.files[0]
  
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        showCustomAlert('error', "File terlalu besar. Maksimal 10MB")
        this.value = ""
        return
      }

      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        showCustomAlert('error', "Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WebP")
        this.value = ""
        return
      }
  
      // Preview gambar
      const reader = new FileReader()
      reader.onload = (e) => {
        imagePreview.innerHTML = `
                  <div class="preview-item">
                      <img src="${e.target.result}" alt="Preview">
                      <button type="button" class="remove-btn" onclick="removeImage()">×</button>
                  </div>
              `
        document.getElementById("previewImage").innerHTML = `<img src="${e.target.result}" alt="Preview">`
        updateProgress()
      }
      reader.readAsDataURL(file)
    }
  })

function removeImage() {
  imageInput.value = ""
  imagePreview.innerHTML = ""
  document.getElementById("previewImage").innerHTML = '<span class="placeholder-icon">📦</span>'
  updateProgress()
}

// Nama produk character counter
document.getElementById("nama_produk").addEventListener("input", function () {
  document.getElementById("namaCount").textContent = this.value.length
  document.getElementById("previewName").textContent = this.value || "Nama Produk"
  updateProgress()
})

// Harga jual formatter
document.getElementById("harga_jual").addEventListener("input", function () {
  const harga = Number.parseInt(this.value) || 0
  document.getElementById("previewPrice").textContent = "Rp " + harga.toLocaleString("id-ID")
  updateProgress()
})

// Kuantitas updater
document.getElementById("kuantitas").addEventListener("input", function () {
  const stok = Number.parseInt(this.value) || 0
  document.getElementById("previewStock").textContent = "Stok: " + stok
  updateProgress()
})

// Kategori updater
document.getElementById("kategori").addEventListener("change", function () {
  updateProgress()
})

function updateProgress() {
  // Check Informasi Dasar
  const hasImage = document.getElementById("gambar").files.length > 0
  const hasNama = document.getElementById("nama_produk").value.trim() !== ""
  const hasKategori = document.getElementById("kategori").value !== ""
  const infoDasarComplete = hasImage && hasNama && hasKategori

    // Check Detail Produk
    const quillText = quillEditor ? quillEditor.getText().trim() : '';
    const hasDeskripsi = quillText.length > 0
    const detailProdukComplete = hasDeskripsi

  // Check Info Penjualan
  const hasHarga =
    document.getElementById("harga_jual").value !== "" &&
    Number.parseInt(document.getElementById("harga_jual").value) >= 1000
  const hasKuantitas =
    document.getElementById("kuantitas").value !== "" && Number.parseInt(document.getElementById("kuantitas").value) >= 0
  const infoPenjualanComplete = hasHarga && hasKuantitas

  // Check kalau kelar
  const allComplete = infoDasarComplete && detailProdukComplete && infoPenjualanComplete

  // Update submit button
  const submitBtn = document.getElementById("submitFormBtn")
  submitBtn.disabled = !allComplete
  submitBtn.style.background = allComplete ? "#1ba098" : "#666"
  submitBtn.style.cursor = allComplete ? "pointer" : "not-allowed"

  // Update progress indicator
  const progressItems = document.querySelectorAll(".progress-item")

  progressItems.forEach((item) => {
    const section = item.dataset.section
    let isComplete = false

    if (section === "informasi-dasar") {
      isComplete = infoDasarComplete
      document.getElementById("status-informasi-dasar").textContent = isComplete ? "Lengkap" : "Belum lengkap"
    } else if (section === "detail-produk") {
      isComplete = detailProdukComplete
      document.getElementById("status-detail-produk").textContent = isComplete ? "Lengkap" : "Belum lengkap"
    } else if (section === "info-penjualan") {
      isComplete = infoPenjualanComplete
      document.getElementById("status-info-penjualan").textContent = isComplete ? "Lengkap" : "Belum lengkap"
    }

    if (isComplete) {
      item.classList.add("completed")
    } else {
      item.classList.remove("completed")
    }
  })
}

function loadStoreInfo() {
    fetch('/api/seller/store')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('previewStore').textContent = data.data.store_name || 'Nama Toko';
        }
    })
    .catch(error => console.error('Error loading store info:', error));
}

// Update kategori selection dengan preview
document.getElementById("kategori").addEventListener("change", function () {
    const selectedOption = this.options[this.selectedIndex];
    const categoryText = selectedOption.text !== 'Pilih Kategori' ? selectedOption.text : 'Kategori';
    document.getElementById("previewCategory").textContent = categoryText;
    updateProgress();
});

// Load categories dengan update preview
function loadCategories() {
    fetch("/api/seller/products/categories")
    .then((response) => response.json())
    .then((data) => {
        if (data.success) {
            const select = document.getElementById("kategori");
            data.data.forEach((category) => {
                const option = document.createElement("option");
                option.value = category.category_id;
                option.textContent = category.name;
                select.appendChild(option);
            });
        }
    })
    .catch((error) => console.error("Error loading categories:", error));
}

document.getElementById("productForm").addEventListener("submit", function (e) {
  e.preventDefault()

  const submitBtn = document.getElementById("submitFormBtn")
  
  if (submitBtn.disabled) {
    showCustomAlert('error', "Gagal Mengirim: Lengkapi semua field yang diperlukan terlebih dahulu")
    return
  }

    // Validate Quill content
    const quillText = quillEditor.getText().trim();
    if (quillText.length > 2000) {
        showCustomAlert('error', "Deskripsi terlalu panjang! Maksimal 2000 karakter.");
        return;
    }

  const originalText = submitBtn.textContent
  submitBtn.disabled = true
  submitBtn.textContent = "Mengirim..."

  const formData = new FormData(this)

  fetch("/api/seller/products", {
    method: "POST",
    body: formData,
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        showCustomAlert('success', "Produk berhasil ditambahkan!")
        window.location.href = "/seller/products"
      } else {
        showCustomAlert('error', "Error: " + data.message)
      }
    })
    .catch((error) => {
      console.error("Error:", error)
      showCustomAlert('error', "Network error. Silakan coba lagi.")
    })
    .finally(() => {
      submitBtn.disabled = false
      submitBtn.textContent = originalText
    })
})

document.getElementById("submitFormBtn").addEventListener("click", function(e) {
  e.preventDefault()
  
  if (this.disabled) {
    showCustomAlert('error', "Gagal Mengirim: Lengkapi semua field yang diperlukan terlebih dahulu")
    return
  }
  
  document.getElementById("productForm").dispatchEvent(new Event('submit'))
})

function goBack() {
  window.location.href = "/seller/products"
}

document.addEventListener("DOMContentLoaded", () => {
  updateProgress()
})