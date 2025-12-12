let ordersData = [];
let filteredOrders = [];
let visibleCount = 4;
const ITEMS_PER_PAGE = 3;


function formatRupiah(number) {
  return new Intl.NumberFormat('id-ID').format(number);
}

const statusMap = {
  waiting_approval: 'status-pending',
  approved: 'status-processing',
  on_delivery: 'status-processing',
  received: 'status-success',
  rejected: 'status-failed'
};

function createOrderItem(order) {
  const statusClass = statusMap[order.status] || '';
  
  // Logic button konfirmasi (existing)
  let confirmButton = '';
  if (order.status === 'on_delivery' && new Date(order.deliveryTime) <= new Date()) {
    confirmButton = `<button class="btn btn-success btn-confirm" data-id="${order.id}">Konfirmasi Diterima</button>`;
  }

  return `
    <div class="order-item">
      <div class="order-header">
        </div>

      <div class="order-body">
        <div class="product-list">
          ${order.products.map(product => {
            const image_path = product.image && product.image.includes('/public/') ? product.image : `/public/uploads/products/${product.image || 'placeholder.jpg'}`;
            
            // --- TOMBOL REVIEW LOGIC ---
            let reviewBtn = '';
            if (order.status === 'received') {
                // Kita pakai onclick inline untuk memanggil fungsi global
                reviewBtn = `<button onclick="window.openReviewModal(${order.id}, ${product.product_id || product.id})" 
                style="margin-top:5px; padding:5px 10px; font-size:0.8rem; background:#fff; border:1px solid #ddd; cursor:pointer;">
                ⭐ Beri Ulasan</button>`;
            }
            // ---------------------------

            return `
              <div class="product-item">
                <img src="${image_path}" class="product-image">
                <div class="product-details">
                  <div class="product-name">${product.name}</div>
                  <div class="product-quantity">${product.quantity} barang x Rp${formatRupiah(product.price)}</div>
                  ${reviewBtn} </div>
              </div>
            `;
          }).join('')}
        </div>
        </div>
    </div>
  `;
}

async function confirmReceived(orderId) {
  console.log("clicked confirm received with orderID ", orderId);
  const order = ordersData.find(o => o.id == orderId);
  if (!order) return;

  const res = await openConfirmReceivedItem();

  if (!res) return;

  return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/app/controller/buyer/order.php?action=confirm_received`, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      
      xhr.onload = function() {
          console.log("res ", xhr);
          
          if (xhr.status === 200) {
              try {
                  const data = JSON.parse(xhr.responseText);
                  if (data.success) {
                      // Update status di frontend
                      order.status = 'received';
                      order.statusText = 'Diterima';

                      filterOrders(); // re-render daftar order

                      showCustomAlert('success', 'Status order telah diperbarui menjadi Diterima.');
                      resolve();
                  } else {
                      showCustomAlert('error', 'Gagal mengonfirmasi: ' + data.message);
                      reject(new Error(data.message));
                  }
              } catch (err) {
                  console.error(err);
                  showCustomAlert('error', 'Gagal mengonfirmasi. Silakan coba lagi.');
                  reject(err);
              }
          } else {
              showCustomAlert('error', 'HTTP Error: ' + xhr.status);
              reject(new Error('HTTP Error: ' + xhr.status));
          }
      };
      
      xhr.onerror = function() {
          console.error('Network error');
          showCustomAlert('error', 'Gagal mengonfirmasi. Silakan coba lagi.');
          reject(new Error('Network error'));
      };
      
      xhr.send(JSON.stringify({ id: orderId }));
  });
}

// Modal Konfirmasi Received Item
function openConfirmReceivedItem() {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.id = 'address-modal';

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Konfirmasi barang sudah diterima?</h3>
            <div class="modal-actions">
                <div>
                    <button id="cancel-address" class="btn-change">Batal</button>
                    <button id="save-address" class="btn-change">Ya</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('cancel-address').addEventListener('click', () => {
      modal.remove();
      resolve(false);
    });
    document.getElementById('save-address').addEventListener('click', () => { 
      modal.remove();
      resolve(true); 
    })
  })
}

function renderOrders() {
  const orderList = document.getElementById('orderList');
  const loadMoreContainerId = 'loadMoreContainer';

  if (filteredOrders.length === 0) {
    orderList.innerHTML = '<div class="empty-state">Tidak ada transaksi ditemukan</div>';
    return;
  }

  // Render only visible orders
  const visibleOrders = filteredOrders.slice(0, visibleCount);
  orderList.innerHTML = visibleOrders.map(order => createOrderItem(order)).join('');

  // Load More Button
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

  // Event listeners
  document.querySelectorAll('.btn-detail').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const orderId = e.target.dataset.id;
      viewDetail(orderId);
    });
  });

  document.querySelectorAll('.btn-confirm').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const orderId = e.target.dataset.id;
      confirmReceived(orderId);
    });
  });

  const closeBtn = document.querySelector('.close');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
}

function filterOrders() {
  const activeStatusBtn = document.querySelector('.status-btn.active');
  const statusFilter = activeStatusBtn ? activeStatusBtn.dataset.status : '';

  filteredOrders = ordersData
    .filter(order => !statusFilter || order.status === statusFilter)
    .sort((a, b) => new Date(b.date) - new Date(a.date)); // newest first

  visibleCount = ITEMS_PER_PAGE; // reset when filtering
  renderOrders();
}


export function initEventListeners() {  
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      filterOrders();
    });
  });

  document.getElementById('resetFilter').addEventListener('click', function() {
    document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.status-btn[data-status=""]').classList.add('active');
    filteredOrders = [...ordersData];
    renderOrders();
  });
}

function viewDetail(orderId) {
    console.log("clicked view detail with orderID ", orderId)
    console.log(ordersData)
    const order = ordersData.find(o => o.id == orderId);
    console.log(order);
    if (!order) return;

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h2>Detail Order ID: ${order.id}</h2>
        <p><strong>Toko:</strong> ${order.storeName}</p>
        <p><strong>Status:</strong> ${order.statusText}</p>
        <p><strong>Alamat Pengiriman:</strong> ${order.shippingAddress}</p>
        ${order.status === 'on_delivery' ? `<p><strong>Estimasi Delivery:</strong> ${order.estimatedDelivery}</p>` : ''}
        ${order.status === 'rejected' ? `<p><strong>Alasan Ditolak:</strong> ${order.rejectReason}</p><p><strong>Refund:</strong> Rp ${formatRupiah(order.total)}</p>` : ''}
        <h3>Produk:</h3>
        <ul>
            ${order.products.map(p => `<li>${p.name} x${p.quantity} - Rp ${formatRupiah(p.price)}</li>`).join('')}
        </ul>
    `;
    document.getElementById('orderModal').classList.add('active');
}

function closeModal() {
  document.getElementById('orderModal').classList.remove('active');
}

// Fetch order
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
          console.log(data)
          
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
          console.error('Error parsing orders:', err);
          orderList.innerHTML = '<div class="empty-state">Gagal memuat data. Silakan coba lagi.</div>';
          reject(err);
        }
      } else {
        console.error('HTTP Error fetching orders:', xhr.status);
        orderList.innerHTML = '<div class="empty-state">Gagal memuat data. Silakan coba lagi.</div>';
        reject(new Error('HTTP Error: ' + xhr.status));
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error fetching orders');
      orderList.innerHTML = '<div class="empty-state">Gagal memuat data. Silakan coba lagi.</div>';
      reject(new Error('Network error'));
    };
    
    xhr.send();
  });
}

// ==========================================
// LOGIKA TAMBAHAN UNTUK FITUR REVIEW
// ==========================================

// 1. Fungsi untuk Membuka Modal Review
// (Harus di-assign ke window agar bisa dipanggil dari onclick HTML)
window.openReviewModal = function(orderId, productId) {
  const modal = document.getElementById('reviewModal');
  const inputOrderId = document.getElementById('rev_order_id');
  const inputProductId = document.getElementById('rev_product_id');

  if (modal && inputOrderId && inputProductId) {
      inputOrderId.value = orderId;
      inputProductId.value = productId;
      modal.style.display = 'flex'; // Atau 'block', sesuaikan css modalmu
  } else {
      console.error("Elemen modal review tidak ditemukan di DOM");
  }
}

// 2. Event Listener untuk Submit Form Review
// Kita tambahkan ini agar berjalan setelah DOM siap
document.addEventListener('DOMContentLoaded', () => {
  const reviewForm = document.getElementById('reviewForm');
  
  if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const formData = new FormData(e.target);
          const submitBtn = e.target.querySelector('button[type="submit"]');
          
          // Disable button biar ga double submit
          if(submitBtn) {
              submitBtn.disabled = true;
              submitBtn.textContent = 'Mengirim...';
          }

          try {
              const res = await fetch('/api/reviews/create', { 
                  method: 'POST', 
                  body: formData 
              });
              const result = await res.json();
              
              if (result.success) {
                  showCustomAlert('success', 'Ulasan berhasil dikirim!');
                  document.getElementById('reviewModal').style.display = 'none';
                  e.target.reset(); // Reset form
                  // Opsional: Reload order list untuk menghilangkan tombol review jika perlu
              } else {
                  showCustomAlert('error', result.message || 'Gagal mengirim ulasan');
              }
          } catch(err) {
              console.error(err);
              showCustomAlert('error', 'Terjadi kesalahan jaringan');
          } finally {
              if(submitBtn) {
                  submitBtn.disabled = false;
                  submitBtn.textContent = 'Kirim Ulasan';
              }
          }
      });
  }
});