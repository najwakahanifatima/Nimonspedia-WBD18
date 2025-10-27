<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kelola Orders - Seller</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; background: #f5f5f5; }
        .navbar { background: #333; color: white; padding: 1rem; display: flex; justify-content: space-between; align-items: center; }
        .navbar a { color: white; text-decoration: none; margin: 0 1rem; }
        .container { max-width: 1200px; margin: 2rem auto; padding: 0 1rem; }
        .tabs { display: flex; background: white; border-radius: 8px; overflow: hidden; margin-bottom: 1rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .tab { flex: 1; padding: 1rem; text-align: center; cursor: pointer; border: none; background: #f8f9fa; }
        .tab.active { background: #007bff; color: white; }
        .controls { background: white; padding: 1rem; border-radius: 8px; margin-bottom: 1rem; display: flex; gap: 1rem; align-items: center; }
        .controls input, .controls select { padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; }
        .table-container { background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 1rem; text-align: left; border-bottom: 1px solid #eee; }
        th { background: #f8f9fa; font-weight: bold; }
        .status-badge { padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.75rem; font-weight: bold; }
        .status-waiting { background: #fff3cd; color: #856404; }
        .status-approved { background: #d4edda; color: #155724; }
        .status-rejected { background: #f8d7da; color: #721c24; }
        .status-delivery { background: #d1ecf1; color: #0c5460; }
        .status-received { background: #d4edda; color: #155724; }
        .btn { padding: 0.5rem 1rem; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; margin-right: 0.5rem; font-size: 0.875rem; }
        .btn:hover { background: #0056b3; }
        .btn-success { background: #28a745; }
        .btn-success:hover { background: #218838; }
        .btn-danger { background: #dc3545; }
        .btn-danger:hover { background: #c82333; }
        .btn-warning { background: #ffc107; color: #212529; }
        .btn-warning:hover { background: #e0a800; }
        .pagination { display: flex; justify-content: center; gap: 0.5rem; margin-top: 1rem; }
        .pagination button { padding: 0.5rem 1rem; border: 1px solid #ddd; background: white; cursor: pointer; }
        .pagination button.active { background: #007bff; color: white; }
        .loading { text-align: center; padding: 2rem; }
        .modal { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; }
        .modal-content { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; padding: 2rem; border-radius: 8px; min-width: 300px; }
        .modal-actions { display: flex; gap: 1rem; margin-top: 1rem; justify-content: flex-end; }
    </style>
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <!-- Navbar -->
    <nav class="navbar">
        <div>
            <a href="/seller/dashboard"><strong>🏪 Nimonspedia Seller</strong></a>
            <a href="/seller/dashboard">Dashboard</a>
            <a href="/seller/products">Produk</a>
            <a href="/seller/orders">Orders</a>
        </div>
        <div>
            <a href="/public/guest.php" onclick="logout()">Logout</a>
        </div>
    </nav>

    <div class="container">
        <h1>Kelola Orders</h1>

        <!-- Status Tabs -->
        <div class="tabs">
            <button class="tab active" onclick="filterByStatus('')">Semua</button>
            <button class="tab" onclick="filterByStatus('waiting_approval')">Menunggu Persetujuan</button>
            <button class="tab" onclick="filterByStatus('approved')">Disetujui</button>
            <button class="tab" onclick="filterByStatus('on_delivery')">Dalam Pengiriman</button>
            <button class="tab" onclick="filterByStatus('received')">Diterima</button>
            <button class="tab" onclick="filterByStatus('rejected')">Ditolak</button>
        </div>

        <!-- Controls -->
        <div class="controls">
            <input type="text" id="searchInput" placeholder="Cari Order ID atau nama buyer..." style="min-width: 250px;">
            
            <select id="limitSelect">
                <option value="8">8 per halaman</option>
                <option value="4">4 per halaman</option>
                <option value="12">12 per halaman</option>
                <option value="20">20 per halaman</option>
            </select>
        </div>

        <div class="table-container">
            <div id="loading" class="loading">
                <p>Loading orders...</p>
            </div>

            <table id="ordersTable" style="display: none;">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Tanggal</th>
                        <th>Buyer</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody id="ordersBody">
                </tbody>
            </table>
        </div>

        <div id="pagination" class="pagination" style="display: none;"></div>
    </div>

    <div id="rejectModal" class="modal">
        <div class="modal-content">
            <h3>Tolak Order</h3>
            <p>Masukkan alasan penolakan:</p>
            <textarea id="rejectReason" style="width: 100%; height: 100px; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;" required></textarea>
            <div class="modal-actions">
                <button class="btn btn-danger" onclick="confirmReject()">Tolak Order</button>
                <button class="btn" onclick="closeModal('rejectModal')">Batal</button>
            </div>
        </div>
    </div>

    <div id="shipModal" class="modal">
        <div class="modal-content">
            <h3>Kirim Barang</h3>
            <p>Masukkan estimasi waktu pengiriman:</p>
            <input type="date" id="deliveryDate" style="width: 100%; padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px;" required>
            <div class="modal-actions">
                <button class="btn btn-warning" onclick="confirmShip()">Kirim Barang</button>
                <button class="btn" onclick="closeModal('shipModal')">Batal</button>
            </div>
        </div>
    </div>

    <script>
        let currentPage = 1;
        let currentLimit = 8;
        let currentStatus = '';
        let currentOrderId = null;
        let searchTimeout;

        checkAuth({
            requireAuth: true,
            allowedRoles: ['SELLER'],
            redirectIfNotAuth: '/public/guest.php',
            onSuccess: function(data) {
                loadOrders();
            }
        });

        // Event listeners
        document.getElementById('searchInput').addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentPage = 1;
                loadOrders();
            }, 500);
        });

        document.getElementById('limitSelect').addEventListener('change', function() {
            currentLimit = parseInt(this.value);
            currentPage = 1;
            loadOrders();
        });

        function filterByStatus(status) {
            currentStatus = status;
            currentPage = 1;
            
            // Update active tab
            document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
            event.target.classList.add('active');
            
            loadOrders();
        }

        function loadOrders() {
            const search = document.getElementById('searchInput').value;

            const params = new URLSearchParams({
                page: currentPage,
                limit: currentLimit
            });

            if (search) params.append('search', search);
            if (currentStatus) params.append('status', currentStatus);

            document.getElementById('loading').style.display = 'block';
            document.getElementById('ordersTable').style.display = 'none';
            document.getElementById('pagination').style.display = 'none';

            fetch(`/api/seller/orders?${params}`)
            .then(response => response.json())
            .then(data => {
                document.getElementById('loading').style.display = 'none';

                if (data.success) {
                    displayOrders(data.data);
                    displayPagination(data.pagination);
                    document.getElementById('ordersTable').style.display = 'table';
                    document.getElementById('pagination').style.display = 'flex';
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                document.getElementById('loading').style.display = 'none';
                console.error('Error:', error);
                alert('Network error');
            });
        }

        function displayOrders(orders) {
            const tbody = document.getElementById('ordersBody');
            tbody.innerHTML = '';

            orders.forEach(order => {
                const row = document.createElement('tr');
                
                const statusClass = `status-${order.status.replace('_', '')}`;
                const statusText = {
                    'waiting_approval': 'Menunggu Persetujuan',
                    'approved': 'Disetujui',
                    'rejected': 'Ditolak',
                    'on_delivery': 'Dalam Pengiriman',
                    'received': 'Diterima'
                }[order.status] || order.status;

                let actions = '';
                if (order.status === 'waiting_approval') {
                    actions = `
                        <button class="btn btn-success" onclick="approveOrder(${order.order_id})">Setujui</button>
                        <button class="btn btn-danger" onclick="showRejectModal(${order.order_id})">Tolak</button>
                    `;
                } else if (order.status === 'approved') {
                    actions = `<button class="btn btn-warning" onclick="showShipModal(${order.order_id})">Kirim Barang</button>`;
                }

                row.innerHTML = `
                    <td><strong>#${order.order_id}</strong></td>
                    <td>${new Date(order.created_at).toLocaleDateString('id-ID')}</td>
                    <td>
                        <strong>${order.buyer_name}</strong><br>
                        <small>${order.buyer_email}</small>
                    </td>
                    <td>Rp ${new Intl.NumberFormat('id-ID').format(order.total_price)}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>${actions}</td>
                `;
                tbody.appendChild(row);
            });
        }

        function displayPagination(pagination) {
            const container = document.getElementById('pagination');
            container.innerHTML = '';

            if (pagination.current_page > 1) {
                const prevBtn = document.createElement('button');
                prevBtn.textContent = '← Previous';
                prevBtn.onclick = () => {
                    currentPage = pagination.current_page - 1;
                    loadOrders();
                };
                container.appendChild(prevBtn);
            }

            for (let i = 1; i <= pagination.total_pages; i++) {
                const pageBtn = document.createElement('button');
                pageBtn.textContent = i;
                pageBtn.className = i === pagination.current_page ? 'active' : '';
                pageBtn.onclick = () => {
                    currentPage = i;
                    loadOrders();
                };
                container.appendChild(pageBtn);
            }

            if (pagination.current_page < pagination.total_pages) {
                const nextBtn = document.createElement('button');
                nextBtn.textContent = 'Next →';
                nextBtn.onclick = () => {
                    currentPage = pagination.current_page + 1;
                    loadOrders();
                };
                container.appendChild(nextBtn);
            }
        }

        function approveOrder(orderId) {
            if (confirm('Apakah Anda yakin ingin menyetujui order ini?')) {
                fetch(`/api/seller/orders/${orderId}?action=approve`, {
                    method: 'POST'
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        alert('Order berhasil disetujui');
                        loadOrders();
                    } else {
                        alert('Error: ' + data.message);
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    alert('Network error');
                });
            }
        }

        function showRejectModal(orderId) {
            currentOrderId = orderId;
            document.getElementById('rejectReason').value = '';
            document.getElementById('rejectModal').style.display = 'block';
        }

        function confirmReject() {
            const reason = document.getElementById('rejectReason').value.trim();
            if (!reason) {
                alert('Alasan penolakan harus diisi');
                return;
            }

            const formData = new FormData();
            formData.append('reason', reason);

            fetch(`/api/seller/orders/${currentOrderId}?action=reject`, {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Order berhasil ditolak dan balance buyer dikembalikan');
                    closeModal('rejectModal');
                    loadOrders();
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Network error');
            });
        }

        function showShipModal(orderId) {
            currentOrderId = orderId;
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            document.getElementById('deliveryDate').value = tomorrow.toISOString().split('T')[0];
            document.getElementById('shipModal').style.display = 'block';
        }

        function confirmShip() {
            const deliveryDate = document.getElementById('deliveryDate').value;
            if (!deliveryDate) {
                alert('Tanggal pengiriman harus dipilih');
                return;
            }

            const formData = new FormData();
            formData.append('delivery_time', deliveryDate);

            fetch(`/api/seller/orders/${currentOrderId}?action=ship`, {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Barang berhasil dikirim');
                    closeModal('shipModal');
                    loadOrders();
                } else {
                    alert('Error: ' + data.message);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Network error');
            });
        }

        function closeModal(modalId) {
            document.getElementById(modalId).style.display = 'none';
        }

        function logout() {
            window.location.href = '/public/guest.php';
        }

        window.onclick = function(event) {
            if (event.target.classList.contains('modal')) {
                event.target.style.display = 'none';
            }
        }
    </script>
</body>
</html>