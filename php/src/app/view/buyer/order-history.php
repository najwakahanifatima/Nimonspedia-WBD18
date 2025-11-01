<?php
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

$user = AuthMiddleware::getUser();
$authenticated = AuthMiddleware::isAuthenticated();
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Daftar Transaksi</title>
  <link rel="stylesheet" href="/public/css/global.css">
  <link rel="stylesheet" href="/public/css/order-history.css">
  <link rel="icon" href="/public/img/favicon.svg">
  <link rel="stylesheet" href="/public/css/alert.css">
  <link rel="stylesheet" href="/public/css/components/modal.css">
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
  <div class="container">
    
    <h1>Daftar Transaksi</h1>
    <!-- Filter Section -->
    <div class="filter-section">
      <div class="status-filter-wrapper">
        <div class="status-filter">
          <label>Status</label>
          <button class="status-btn active" data-status="">Semua</button>
          <button class="status-btn" data-status="waiting_approval">Menunggu Konfirmasi</button>
          <button class="status-btn" data-status="approved">Sedang Diproses</button>
          <button class="status-btn" data-status="on_delivery">Sedang Dikirim</button>
          <button class="status-btn" data-status="received">Diterima</button>
          <button class="status-btn" data-status="rejected">Ditolak</button>
          <button class="reset-filter" id="resetFilter">Reset Filter</button>
        </div>
      </div>
    </div>

    <!-- Order List -->
    <div id="orderList"></div>
  </div>

  <!-- Modal Detail -->
  <div id="orderModal" class="modal">
    <div class="modal-content">
      <span class="close">&times;</span>
      <div id="modalBody"></div>
    </div>
  </div>

  <script type="module" src="/public/javascript/order-history.js"></script>
  <script src="/public/javascript/checkAuth.js"></script>
  <script src="/public/javascript/alert.js"></script>

  <script type="module">
      import { initEventListeners, fetchOrders } from "/public/javascript/order-history.js";
      
      window.user = <?= json_encode($user) ?>;
      console.log(window.user);
      checkAuth({
          requireAuth: true,
          allowedRoles: ['BUYER'],
          redirectIfNotAuth: '/explore',
          onSuccess: function(data) {
              initEventListeners();
              fetchOrders();
          }
      });

  </script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>
