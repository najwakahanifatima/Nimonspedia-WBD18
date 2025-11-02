let currentPage = 1
let currentLimit = 10 
let currentStatus = ""
let currentSort = "created_at_desc"
let currentOrderId = null
let searchTimeout

// Initialize
checkAuth({
    requireAuth: true,
    allowedRoles: ['SELLER'],
    redirectIfNotAuth: '/explore',
    onSuccess: function(data) {
        loadOrders()
        setupEventListeners()
    }
});

function setupEventListeners() {
  document.getElementById("searchInput").addEventListener("input", () => {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      currentPage = 1
      loadOrders()
    }, 500)
  })

  // Limit select listener
  document.getElementById('limitSelect').addEventListener('change', function() {
    currentLimit = parseInt(this.value);
    currentPage = 1;
    loadOrders();
  });
}

function filterByStatus(status) {
  currentStatus = status
  currentPage = 1

  document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"))
  event.target.classList.add("active")

  loadOrders()
}

function handleSort() {
  currentSort = document.getElementById("sortSelect").value
  currentPage = 1
  loadOrders()
}

function loadOrders() {
  const search = document.getElementById("searchInput").value

  const params = new URLSearchParams({
    page: currentPage,
    limit: currentLimit,
    sort: currentSort,
  })

  if (search) params.append("search", search)
  if (currentStatus) params.append("status", currentStatus)

  document.getElementById("loading").style.display = "block"
  document.getElementById("ordersTable").style.display = "none"
  document.getElementById("emptyState").style.display = "none"
  document.getElementById("paginationSection").style.display = "none"

  const xhr = new XMLHttpRequest();
  xhr.open('GET', `/api/seller/orders?${params}`, true);
  
  xhr.onload = function() {
    document.getElementById("loading").style.display = "none"
    
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.success) {
          if (data.data.length === 0) {
            document.getElementById("emptyState").style.display = "block"
          } else {
            displayOrders(data.data)
            displayPagination(data.pagination)
            document.getElementById("ordersTable").style.display = "table"
            document.getElementById("paginationSection").style.display = "flex"
          }
        } else {
          showCustomAlert('error', "Error: " + data.message)
        }
      } catch (error) {
        console.error("Error parsing response:", error)
        showCustomAlert('error', "Network error")
      }
    } else {
      showCustomAlert('error', "HTTP Error: " + xhr.status)
    }
  };
  
  xhr.onerror = function() {
    document.getElementById("loading").style.display = "none"
    console.error("Network error")
    showCustomAlert('error', "Network error")
  };
  
  xhr.send();
}

function displayOrders(orders) {
  const tbody = document.getElementById("ordersBody")
  tbody.innerHTML = ""

  orders.forEach((order) => {
    const row = document.createElement("tr")

    const statusClass = `status-${order.status}`
    const statusText =
      {
        waiting_approval: "Menunggu Persetujuan",
        approved: "Disetujui",
        rejected: "Ditolak",
        on_delivery: "Dikirim",
        received: "Diterima",
      }[order.status] || order.status

    const productList =
      order.items && order.items.length > 0 
        ? order.items.map((p) => `${p.product_name} (x${p.quantity})`).join(", ")
        : "N/A"

    let actions = `<button class="btn btn-primary" onclick="showDetailModal(${order.order_id})">Lihat Detail</button>`

    if (order.status === "waiting_approval") {
      actions += `
                <button class="btn btn-success" onclick="approveOrder(${order.order_id})">Setujui</button>
                <button class="btn btn-danger" onclick="showRejectModal(${order.order_id})">Tolak</button>
            `
    } else if (order.status === "approved") {
      actions += `<button class="btn btn-warning" onclick="showShipModal(${order.order_id})">Kirim Barang</button>`
    }

    row.innerHTML = `
            <td><strong>#${order.order_id}</strong></td>
            <td>${new Date(order.created_at).toLocaleDateString("id-ID")}</td>
            <td>
                <strong>${order.buyer_name}</strong><br>
                <small>${order.buyer_email}</small>
            </td>
            <td>${productList}</td>
            <td>Rp ${new Intl.NumberFormat("id-ID").format(order.total_price)}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>${actions}</td>
        `
    tbody.appendChild(row)
  })
}

// Updated pagination function
function displayPagination(pagination) {
  document.getElementById('totalRows').textContent = pagination.total_items || 0;
  const pageNumbers = document.getElementById('pageNumbers');
  pageNumbers.innerHTML = '';

  const startPage = Math.max(1, pagination.current_page - 2);
  const endPage = Math.min(pagination.total_pages, startPage + 4);

  for (let i = startPage; i <= endPage; i++) {
    const pageBtn = document.createElement('button');
    pageBtn.textContent = i;
    pageBtn.className = `page-btn ${i === pagination.current_page ? 'active' : ''}`;
    pageBtn.onclick = () => {
      currentPage = i;
      loadOrders();
    };
    pageNumbers.appendChild(pageBtn);
  }

  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  prevBtn.disabled = pagination.current_page <= 1;
  nextBtn.disabled = pagination.current_page >= pagination.total_pages;

  prevBtn.onclick = () => {
    if (pagination.current_page > 1) {
      currentPage = pagination.current_page - 1;
      loadOrders();
    }
  };

  nextBtn.onclick = () => {
    if (pagination.current_page < pagination.total_pages) {
      currentPage = pagination.current_page + 1;
      loadOrders();
    }
  };
}

function showDetailModal(orderId) {
  currentOrderId = orderId

  const xhr = new XMLHttpRequest();
  xhr.open('GET', `/api/seller/orders/${orderId}`, true);
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.success) {
          const order = data.data

          document.getElementById("buyerName").textContent = order.buyer_name
          document.getElementById("buyerEmail").textContent = order.buyer_email
          document.getElementById("buyerPhone").textContent = order.buyer_phone || "N/A"
          document.getElementById("buyerAddress").textContent = order.buyer_address || "N/A"

          const productsBody = document.getElementById("productsBody")
          productsBody.innerHTML = ""

          if (order.items && order.items.length > 0) {
            order.items.forEach((item) => {
              const row = document.createElement("tr")
              const subtotal = item.price_at_order * item.quantity
              row.innerHTML = `
                              <td>${item.product_name}</td>
                              <td>${item.quantity}</td>
                              <td>Rp ${new Intl.NumberFormat("id-ID").format(item.price_at_order)}</td>
                              <td>Rp ${new Intl.NumberFormat("id-ID").format(subtotal)}</td>
                          `
              productsBody.appendChild(row)
            })
          }

          document.getElementById("totalPrice").textContent =
            `Rp ${new Intl.NumberFormat("id-ID").format(order.total_price)}`
          document.getElementById("paymentStatus").textContent = "Sudah Dibayar"

          const statusHistory = document.getElementById("statusHistory")
          statusHistory.innerHTML = ""

          if (order.status_history && order.status_history.length > 0) {
            order.status_history.forEach((history) => {
              const historyDiv = document.createElement("div")
              historyDiv.style.marginBottom = "0.75rem"
              historyDiv.innerHTML = `
                              <p><strong>${history.status}</strong></p>
                              <small>${new Date(history.created_at).toLocaleString("id-ID")}</small>
                          `
              statusHistory.appendChild(historyDiv)
            })
          } else {
            statusHistory.innerHTML = "<p>Tidak ada riwayat status</p>"
          }

          document.getElementById("detailModal").style.display = "block"
        }
      } catch (error) {
        console.error("Error parsing response:", error)
        showCustomAlert('error', "Gagal memuat detail pesanan")
      }
    } else {
      showCustomAlert('error', "HTTP Error: " + xhr.status)
    }
  };
  
  xhr.onerror = function() {
    console.error("Network error")
    showCustomAlert('error', "Gagal memuat detail pesanan")
  };
  
  xhr.send();
}

async function approveOrder(orderId) {
  const res = await openConfirmApprovalOrder();

  if (!res) {
    return;
  };

  const xhr = new XMLHttpRequest();
  xhr.open('POST', `/api/seller/orders/${orderId}?action=approve`, true);
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.success) {
          showCustomAlert('success', "Pesanan berhasil disetujui")
          loadOrders()
        } else {
          showCustomAlert('error', "Error: " + data.message)
        }
      } catch (error) {
        console.error("Error parsing response:", error)
        showCustomAlert('error', "Network error")
      }
    } else {
      showCustomAlert('error', "HTTP Error: " + xhr.status)
    }
  };
  
  xhr.onerror = function() {
    console.error("Network error")
    showCustomAlert('error', "Network error")
  };
    
    xhr.send();
}

// Untuk confirm order
function openConfirmApprovalOrder() {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.id = 'address-modal';

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Apakah Anda yakin ingin menyetujui pesanan ini?</h3>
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

function showRejectModal(orderId) {
  currentOrderId = orderId
  document.getElementById("rejectReason").value = ""
  document.getElementById("rejectModal").style.display = "block"
}

function confirmReject() {
  const reason = document.getElementById("rejectReason").value.trim()
  if (!reason) {
    showCustomAlert('error', "Alasan penolakan harus diisi")
    return
  }

  const formData = new FormData()
  formData.append("reason", reason)

  const xhr = new XMLHttpRequest();
  xhr.open('POST', `/api/seller/orders/${currentOrderId}?action=reject`, true);
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.success) {
          showCustomAlert('success', "Pesanan berhasil ditolak")
          closeModal("rejectModal")
          loadOrders()
        } else {
          showCustomAlert('error', "Error: " + data.message)
        }
      } catch (error) {
        console.error("Error parsing response:", error)
        showCustomAlert('error', "Network error")
      }
    } else {
      showCustomAlert('error', "HTTP Error: " + xhr.status)
    }
  };
  
  xhr.onerror = function() {
    console.error("Network error")
    showCustomAlert('error', "Network error")
  };
  
  xhr.send(formData);
}

function showShipModal(orderId) {
  currentOrderId = orderId
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  document.getElementById("deliveryDate").value = tomorrow.toISOString().split("T")[0]
  document.getElementById("shipModal").style.display = "block"
}

function confirmShip() {
  const deliveryDate = document.getElementById("deliveryDate").value
  if (!deliveryDate) {
    showCustomAlert('error', "Tanggal pengiriman harus dipilih")
    return
  }

  const formData = new FormData()
  formData.append("delivery_time", deliveryDate)

  const xhr = new XMLHttpRequest();
  xhr.open('POST', `/api/seller/orders/${currentOrderId}?action=ship`, true);
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.success) {
          showCustomAlert('success', "Barang berhasil dikirim")
          closeModal("shipModal")
          loadOrders()
        } else {
          showCustomAlert('error', "Error: " + data.message)
        }
      } catch (error) {
        console.error("Error parsing response:", error)
        showCustomAlert('error', "Network error")
      }
    } else {
      showCustomAlert('error', "HTTP Error: " + xhr.status)
    }
  };
  
  xhr.onerror = function() {
    console.error("Network error")
    showCustomAlert('error', "Network error")
  };
  
  xhr.send(formData);
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = "none"
}

// Close modal when clicking outside
window.onclick = (event) => {
  if (event.target.classList.contains("modal")) {
    event.target.style.display = "none"
  }
}