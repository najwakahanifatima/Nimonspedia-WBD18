let ordersData = [];
let filteredOrders = [];
let visibleCount = 4;
const ITEMS_PER_PAGE = 3;

// --- 1. UTILS ---
function formatRupiah(number) {
  const val = Number(number) || 0;
  return new Intl.NumberFormat('id-ID').format(val);
}

const statusMap = {
  waiting_approval: 'status-pending',
  approved: 'status-processing',
  on_delivery: 'status-processing',
  received: 'status-success',
  rejected: 'status-failed'
};

// --- 2. RENDER ITEM (TERMASUK TOMBOL REVIEW) ---
function createOrderItem(order) {
  const statusClass = statusMap[order.status] || '';

  // Logic Tombol Action
  let actionButtonsHtml = '';

  // A. Kalau sedang dikirim -> Tombol Konfirmasi
  if (order.status === 'on_delivery' && order.deliveryTime && new Date(order.deliveryTime) <= new Date()) {
    actionButtonsHtml = `<button class="btn btn-success btn-confirm" data-id="${order.id}">Konfirmasi Diterima</button>`;
  }
  
  // B. Kalau sudah diterima -> Cek Review
  else if (order.status === 'received') {
    // Pastikan backend mengirim field 'is_reviewed' (true/false atau 1/0)
    if (order.is_reviewed == 1 || order.is_reviewed === true) {
        actionButtonsHtml = `<span style="color:green; font-weight:bold; padding: 8px;">✅ Sudah Diulas</span>`;
    } else {
        actionButtonsHtml = `<button class="btn btn-warning btn-review" data-id="${order.id}" style="background-color: #ffc107; color: #000;">⭐ Beri Ulasan</button>`;
    }
  }

  return `
    <div class="order-item">
      <div class="order-header">
        <div class="order-info">
          <div class="order-type">
            <span>🛍️</span>
            <span class="order-store">${order.storeName || 'Toko'}</span>
            <span class="order-date">${order.date}</span>
          </div>
          <span class="order-status ${statusClass}">${order.statusText}</span>
          <div class="order-id">ID: ${order.id}</div>
        </div>
      </div>

      <div class="order-body">
        <div class="product-list">
          ${order.products.map(product => {
            const image_path = product.image && product.image.includes('/public/uploads/products/') 
              ? product.image 
              : `/public/uploads/products/${product.image || 'placeholder.jpg'}`;
              
            return `
              <div class="product-item">
                <img src="${image_path}" alt="${product.name}" class="product-image">
                <div class="product-details">
                  <div class="product-name">${product.name}</div>
                  <div class="product-quantity">${product.quantity} barang x Rp${formatRupiah(product.price)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="order-actions">
          <div class="order-total">
            <div class="total-label">Total Belanja</div>
            <div class="total-amount">Rp ${formatRupiah(order.total)}</div>
          </div>
          <div class="action-buttons">
            <button class="btn btn-detail" data-id="${order.id}">Lihat Detail</button>
            ${actionButtonsHtml}
          </div>
        </div>
      </div>
    </div>
  `;
}

// --- 3. LOGIC REVIEW & RATING (BARU) ---

// Fungsi membuka Modal Review
function openReviewModal(orderId) {
    // Hapus modal lama jika ada (biar ga numpuk)
    const existingModal = document.getElementById('review-modal-dynamic');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.id = 'review-modal-dynamic';
    modal.className = 'modal active'; // Langsung active biar muncul
    
    // Style inline sederhana untuk bintang (bisa dipindah ke CSS)
    const starStyle = `cursor: pointer; font-size: 30px; color: #ccc; transition: color 0.2s;`;
    
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <span class="close-review" style="float:right; cursor:pointer; font-size:24px;">&times;</span>
            <h3>Beri Ulasan Pesanan #${orderId}</h3>
            
            <div style="text-align: center; margin: 20px 0;">
                <div id="star-container">
                    <span class="star-rating" data-value="1" style="${starStyle}">★</span>
                    <span class="star-rating" data-value="2" style="${starStyle}">★</span>
                    <span class="star-rating" data-value="3" style="${starStyle}">★</span>
                    <span class="star-rating" data-value="4" style="${starStyle}">★</span>
                    <span class="star-rating" data-value="5" style="${starStyle}">★</span>
                </div>
                <p id="rating-text">Silakan pilih bintang</p>
            </div>

            <textarea id="review-comment" placeholder="Tulis pengalaman belanjamu di sini..." 
                      style="width: 100%; height: 100px; padding: 10px; border-radius: 5px; border: 1px solid #ddd;"></textarea>
            
            <div class="modal-actions" style="margin-top: 20px; text-align: right;">
                <button id="cancel-review" class="btn btn-secondary" style="margin-right: 10px;">Batal</button>
                <button id="submit-review" class="btn btn-primary" disabled style="opacity: 0.5; cursor: not-allowed;">Kirim Ulasan</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Event Listener untuk Modal Review
    let selectedRating = 0;
    const stars = modal.querySelectorAll('.star-rating');
    const submitBtn = modal.querySelector('#submit-review');
    const ratingText = modal.querySelector('#rating-text');

    // Logic Bintang (Hover & Click)
    stars.forEach(star => {
        star.addEventListener('click', function() {
            selectedRating = this.dataset.value;
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
            submitBtn.style.cursor = 'pointer';
            
            // Update warna bintang
            stars.forEach(s => {
                s.style.color = s.dataset.value <= selectedRating ? '#ffc107' : '#ccc';
            });
            ratingText.textContent = `Kamu memberi bintang ${selectedRating}`;
        });
    });

    // Close Modal
    const closeModalReview = () => modal.remove();
    modal.querySelector('.close-review').addEventListener('click', closeModalReview);
    modal.querySelector('#cancel-review').addEventListener('click', closeModalReview);

    // Submit Review
    submitBtn.addEventListener('click', () => {
        const comment = modal.querySelector('#review-comment').value;
        submitReviewToBackend(orderId, selectedRating, comment, modal);
    });
}

async function submitReviewToBackend(orderId, rating, comment, modalInstance) {
    const submitBtn = modalInstance.querySelector('#submit-review');
    submitBtn.textContent = "Mengirim...";
    
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('order_id', orderId);
        formData.append('rating', rating);
        formData.append('comment', comment);
        
        // Cari product_id dari order
        const order = ordersData.find(o => o.id == orderId);
        if (order && order.products && order.products.length > 0) {
            // Ambil product pertama jika ada multiple products
            formData.append('product_id', order.products[0].id);
        }
        
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `/app/controller/ReviewController.php`, true);

        xhr.onload = function() {
            if (xhr.status === 201 || xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        showCustomAlert('success', 'Terima kasih atas ulasannya!');
                        
                        // Update data lokal
                        const order = ordersData.find(o => o.id == orderId);
                        if(order) order.is_reviewed = true;
                        
                        filterOrders();
                        modalInstance.remove();
                        resolve();
                    } else {
                        showCustomAlert('error', data.message || 'Gagal mengirim ulasan');
                        submitBtn.textContent = "Kirim Ulasan";
                    }
                } catch (e) {
                    console.error(e);
                    showCustomAlert('error', 'Terjadi kesalahan sistem');
                    submitBtn.textContent = "Kirim Ulasan";
                }
            } else {
                showCustomAlert('error', 'Gagal menghubungi server (Status: ' + xhr.status + ')');
                submitBtn.textContent = "Kirim Ulasan";
            }
        };

        xhr.onerror = function() {
            showCustomAlert('error', 'Network error');
            submitBtn.textContent = "Kirim Ulasan";
        };

        xhr.send(formData);
    });
}


// --- 4. LOGIC CONFIRM RECEIVED (LAMA TAPI FIXED) ---
async function confirmReceived(orderId) {
  const order = ordersData.find(o => o.id == orderId);
  if (!order) return;

  const res = await openConfirmReceivedItem();
  if (!res) return;

  return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/app/controller/buyer/order.php?action=confirm_received`, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      
      xhr.onload = function() {
          if (xhr.status === 200) {
              try {
                  const data = JSON.parse(xhr.responseText);
                  if (data.success) {
                      order.status = 'received';
                      order.statusText = 'Diterima';
                      filterOrders();
                      showCustomAlert('success', 'Status order diperbarui. Kamu sekarang bisa memberi ulasan!');
                      resolve();
                  } else {
                      showCustomAlert('error', data.message);
                  }
              } catch (err) {
                  showCustomAlert('error', 'Gagal memproses data.');
              }
          }
      };
      xhr.send(JSON.stringify({ id: orderId }));
  });
}

function openConfirmReceivedItem() {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.id = 'confirm-modal';
    modal.className = 'modal active'; // Gunakan class modal biar style konsisten

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Konfirmasi barang sudah diterima?</h3>
            <p>Aksi ini tidak dapat dibatalkan.</p>
            <div class="modal-actions">
                <button id="cancel-confirm" class="btn btn-secondary">Batal</button>
                <button id="save-confirm" class="btn btn-primary">Ya, Sudah Diterima</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('#cancel-confirm').addEventListener('click', () => {
      modal.remove();
      resolve(false);
    });
    modal.querySelector('#save-confirm').addEventListener('click', () => { 
      modal.remove();
      resolve(true); 
    })
  })
}


// --- 5. CORE FUNCTIONS (Render, Filter, Init) ---
function renderOrders() {
  const orderList = document.getElementById('orderList');
  const loadMoreContainerId = 'loadMoreContainer';

  if (filteredOrders.length === 0) {
    orderList.innerHTML = '<div class="empty-state">Tidak ada transaksi ditemukan</div>';
    return;
  }

  const visibleOrders = filteredOrders.slice(0, visibleCount);
  orderList.innerHTML = visibleOrders.map(order => createOrderItem(order)).join('');

  if (visibleCount < filteredOrders.length) {
    let loadMoreContainer = document.getElementById(loadMoreContainerId);
    if (!loadMoreContainer) {
      loadMoreContainer = document.createElement('div');
      loadMoreContainer.id = loadMoreContainerId;
      loadMoreContainer.className = 'load-more-container';
      loadMoreContainer.innerHTML = `<button id="loadMoreBtn" class="btn btn-loadmore">Muat Lebih Banyak</button>`;
      orderList.appendChild(loadMoreContainer);
    }
    document.getElementById('loadMoreBtn').onclick = () => {
      visibleCount += ITEMS_PER_PAGE;
      renderOrders();
    };
  } else {
    const loadMoreContainer = document.getElementById(loadMoreContainerId);
    if (loadMoreContainer) loadMoreContainer.remove();
  }
}

function filterOrders() {
  const activeStatusBtn = document.querySelector('.status-btn.active');
  const statusFilter = activeStatusBtn ? activeStatusBtn.dataset.status : '';

  filteredOrders = ordersData
    .filter(order => !statusFilter || order.status === statusFilter)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  visibleCount = ITEMS_PER_PAGE;
  renderOrders();
}

export function initEventListeners() {  
  // Filter Buttons
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      filterOrders();
    });
  });

  // Reset Filter
  const resetBtn = document.getElementById('resetFilter');
  if(resetBtn) {
      resetBtn.addEventListener('click', function() {
        document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.status-btn[data-status=""]').classList.add('active');
        filteredOrders = [...ordersData];
        renderOrders();
      });
  }

  // --- EVENT DELEGATION (Detail, Confirm, REVIEW) ---
  const orderList = document.getElementById('orderList');
  if (orderList) {
      orderList.addEventListener('click', function(e) {
          const detailBtn = e.target.closest('.btn-detail');
          const confirmBtn = e.target.closest('.btn-confirm');
          const reviewBtn = e.target.closest('.btn-review');

          if (detailBtn) {
              viewDetail(detailBtn.dataset.id);
          } else if (confirmBtn) {
              confirmReceived(confirmBtn.dataset.id);
          } else if (reviewBtn) {
              openReviewModal(reviewBtn.dataset.id);
          }
      });
  }

  // Close Button for Global Modals
  const closeBtn = document.querySelector('.close');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
}

function viewDetail(orderId) {
    const order = ordersData.find(o => o.id == orderId);
    if (!order) return;

    const modalBody = document.getElementById('modalBody');
    const modalElement = document.getElementById('orderModal');
    
    if(!modalBody || !modalElement) {
        console.error("Modal element missing");
        return;
    }

    modalBody.innerHTML = `
        <h2>Detail Order ID: ${order.id}</h2>
        <p><strong>Toko:</strong> ${order.storeName}</p>
        <p><strong>Status:</strong> ${order.statusText}</p>
        <p><strong>Alamat:</strong> ${order.shippingAddress || '-'}</p>
        ${order.status === 'on_delivery' ? `<p><strong>Estimasi:</strong> ${order.estimatedDelivery}</p>` : ''}
        
        <h3>Produk:</h3>
        <ul>
            ${order.products.map(p => `<li>${p.name} x${p.quantity} - Rp ${formatRupiah(p.price)}</li>`).join('')}
        </ul>
    `;
    modalElement.classList.add('active');
}

function closeModal() {
  const modal = document.getElementById('orderModal');
  if(modal) modal.classList.remove('active');
}

// --- 6. FETCH DATA ---
export async function fetchOrders() {
  const orderList = document.getElementById('orderList');
  orderList.innerHTML = '<div class="loading">Memuat data...</div>';
  
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/buyer/order.php?action=get', true);
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (!data || data.length === 0) {
            orderList.innerHTML = '<div class="empty-state">Belum ada transaksi</div>';
            resolve([]); 
            return;
          }
          ordersData = data;
          filteredOrders = [...ordersData];
          filterOrders();
          resolve(data);
        } catch (err) {
          console.error(err);
          orderList.innerHTML = '<div class="empty-state">Error parsing data</div>';
          reject(err);
        }
      } else {
        orderList.innerHTML = '<div class="empty-state">Gagal memuat data</div>';
        reject(new Error(xhr.status));
      }
    };
    xhr.send();
  });
}