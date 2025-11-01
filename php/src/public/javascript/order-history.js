let ordersData = [];
let filteredOrders = [];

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

  // Cek apakah order on_delivery sudah lewat deliveryTime
  let confirmButton = '';
  if (order.status === 'on_delivery' && new Date(order.deliveryTime) <= new Date()) {
    confirmButton = `<button class="btn btn-success btn-confirm" data-id="${order.id}">Konfirmasi Diterima</button>`;
  }

  return `
    <div class="order-item">
      <div class="order-header">
        <div class="order-info">
          <div class="order-type">
            <span>🛍️</span>
            <span class="order-store">${order.storeName}</span>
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
                <img src="${image_path}" 
                     alt="${product.name}" 
                     class="product-image"
                >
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
            <button class="btn btn-detail" data-id="${order.id}">Lihat Detail Transaksi</button>
            ${confirmButton}
          </div>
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

    try {
        // update status
        const response = await fetch(`/app/controller/buyer/order.php?action=confirm_received`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: orderId })
        });

        console.log("res ", response);

        if (!response.ok) throw new Error('Gagal mengonfirmasi');

        // Update status di frontend
        order.status = 'received';
        order.statusText = 'Diterima';

        filterOrders(); // re-render daftar order

        showCustomAlert('success', 'Status order telah diperbarui menjadi Diterima.');
    } catch (err) {
        console.error(err);
        showCustomAlert('error', 'Gagal mengonfirmasi. Silakan coba lagi.');
    }
}

// Modal Konfirmasi Received Item
function openConfirmReceivedItem() {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.id = 'address-modal';

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Hapus item yang dipilih dari keranjang?</h3>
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
  
  if (filteredOrders.length === 0) {
    orderList.innerHTML = '<div class="empty-state">Tidak ada transaksi ditemukan</div>';
    return;
  }

  orderList.innerHTML = filteredOrders.map(order => createOrderItem(order)).join('');
  
  // Event listener untuk tombol detail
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

  // Close modal listener
  const closeBtn = document.querySelector('.close');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }
}

function filterOrders() {
  const activeStatusBtn = document.querySelector('.status-btn.active');
  const statusFilter = activeStatusBtn ? activeStatusBtn.dataset.status : '';

  filteredOrders = ordersData
    .filter(order => !statusFilter || order.status === statusFilter)
    .sort((a, b) => new Date(b.date) - new Date(a.date)); // newest first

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
        ${order.status === 'rejected' ? `<p><strong>Alasan Ditolak:</strong> ${order.rejectReason}</p><p><strong>Refund:</strong> Rp ${formatRupiah(order.refund)}</p>` : ''}
        <h3>Produk:</h3>
        <ul>
            ${order.products.map(p => `<li>${p.name} x${p.quantity} - Rp ${formatRupiah(p.price)}</li>`).join('')}
        </ul>
    `;
    document.getElementById('orderModal').style.display = 'block';
}

function closeModal() {
  document.getElementById('orderModal').style.display = 'none';
}

// Fetch order
export async function fetchOrders() {
  const orderList = document.getElementById('orderList');
  orderList.innerHTML = '<div class="loading">Memuat data...</div>';
  
  try {
    const response = await fetch('/app/controller/buyer/order.php?action=get');
    if (!response.ok) throw new Error('Network error');
    
    const data = await response.json();

    console.log(data)
    
    if (!data || data.length === 0) {
      orderList.innerHTML = '<div class="empty-state">Belum ada transaksi</div>';
      return;
    }
    
    ordersData = data;
    filteredOrders = [...ordersData];

    filterOrders();
  } catch (err) {
    console.error('Error fetching orders:', err);
    orderList.innerHTML = '<div class="empty-state">Gagal memuat data. Silakan coba lagi.</div>';
  }
}