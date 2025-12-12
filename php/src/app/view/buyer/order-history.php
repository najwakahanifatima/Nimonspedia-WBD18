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

  <div id="reviewModal" class="modal" style="display:none; z-index:9999;">
    <div class="modal-content" style="max-width:500px;">
      <span class="close" onclick="document.getElementById('reviewModal').style.display='none'">&times;</span>
      <h2>Tulis Ulasan</h2>
      <form id="reviewForm" enctype="multipart/form-data">
        <input type="hidden" name="order_id" id="rev_order_id">
        <input type="hidden" name="product_id" id="rev_product_id">
        
        <div style="margin-bottom:15px;">
            <label style="display:block; margin-bottom:5px;">Rating:</label>
            <div class="star-rating">
                <select name="rating" id="rev_rating" style="width:100%; padding:8px;">
                    <option value="5">⭐⭐⭐⭐⭐ (Sangat Puas)</option>
                    <option value="4">⭐⭐⭐⭐ (Puas)</option>
                    <option value="3">⭐⭐⭐ (Cukup)</option>
                    <option value="2">⭐⭐ (Kurang)</option>
                    <option value="1">⭐ (Kecewa)</option>
                </select>
            </div>
        </div>
        
        <div style="margin-bottom:15px;">
            <label style="display:block; margin-bottom:5px;">Ulasan:</label>
            <textarea name="comment" maxlength="500" placeholder="Bagaimana kualitas produk ini?" style="width:100%; height:100px; padding:8px;"></textarea>
        </div>
        
        <div style="margin-bottom:15px;">
            <label style="display:block; margin-bottom:5px;">Foto (Opsional, Max 3):</label>
            <input type="file" name="images[]" multiple accept="image/*" style="width:100%;">
        </div>
        
        <button type="submit" class="btn" style="width:100%;">Kirim Ulasan</button>
      </form>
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
