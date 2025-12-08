<?php
if (!isset($_SESSION['user_id'])) {
    header('Location: /login');
    exit;
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pembayaran Gagal - Nimonspedia</title>
    <link rel="stylesheet" href="/public/css/global.css">
    <style>
        .payment-result {
            max-width: 600px;
            margin: 100px auto;
            padding: 40px;
            text-align: center;
            background: white;
            border-radius: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .error-icon {
            width: 80px;
            height: 80px;
            background: #ef4444;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            font-size: 48px;
            color: white;
        }
        .btn-retry {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 32px;
            background: #1ba098;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
        }
    </style>
</head>
<body>
    <div class="payment-result">
        <div class="error-icon">✕</div>
        <h1>Pembayaran Gagal</h1>
        <p>Transaksi Anda tidak berhasil diproses.</p>
        <p style="font-size: 14px; color: #6b7280; margin-top: 10px;">
            Silakan coba lagi atau hubungi customer service.
        </p>
        <a href="/profile" class="btn-retry">Coba Lagi</a>
    </div>
</body>
</html>