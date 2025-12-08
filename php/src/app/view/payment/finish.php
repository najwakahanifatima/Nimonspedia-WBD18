<?php
if (!isset($_SESSION['user_id'])) {
    header('Location: /login');
    exit;
}

$orderId = $_GET['order_id'] ?? null;
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pembayaran Berhasil - Nimonspedia</title>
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
        .success-icon {
            width: 80px;
            height: 80px;
            background: #10b981;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            font-size: 48px;
            color: white;
        }
        .payment-status {
            font-size: 14px;
            color: #6b7280;
            margin: 10px 0;
        }
        .btn-home {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 32px;
            background: #1ba098;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
        }
        .btn-home:hover {
            background: #158f87;
        }
        .loading {
            margin: 20px 0;
        }
        .spinner {
            border: 3px solid #f3f3f3;
            border-top: 3px solid #1ba098;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto;
        }
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    </style>
</head>
<body>
    <div class="payment-result">
        <div class="success-icon">✓</div>
        <h1>Pembayaran Berhasil!</h1>
        <p class="payment-status">Transaksi Anda sedang diproses...</p>
        
        <?php if ($orderId): ?>
            <p style="font-size: 12px; color: #9ca3af;">Order ID: <?= htmlspecialchars($orderId) ?></p>
        <?php endif; ?>
        
        <div class="loading">
            <div class="spinner"></div>
            <p style="margin-top: 10px; font-size: 14px;">Memverifikasi pembayaran...</p>
        </div>
        
        <div id="result-message" style="display:none; margin-top: 20px;"></div>
        
        <a href="/profile" class="btn-home">Kembali ke Profile</a>
    </div>

    <script>
        // Poll payment status
        const orderId = '<?= htmlspecialchars($orderId ?? '') ?>';
        
        if (orderId) {
            let attempts = 0;
            const maxAttempts = 20; // 20 seconds max
            
            const checkStatus = setInterval(async () => {
                attempts++;
                
                try {
                    const response = await fetch(`/api/payment/status/${orderId}`, {
                        credentials: 'include'
                    });
                    
                    const data = await response.json();
                    
                    if (data.success && data.data) {
                        const status = data.data.status;
                        
                        if (status === 'success') {
                            clearInterval(checkStatus);
                            document.querySelector('.loading').style.display = 'none';
                            document.querySelector('.payment-status').textContent = 
                                'Pembayaran berhasil dikonfirmasi! Saldo Anda telah ditambahkan.';
                            
                            // Update navbar balance
                            if (window.GetBalanceAndUpdate) {
                                window.GetBalanceAndUpdate('BUYER');
                            }
                            
                            // Redirect after 3 seconds
                            setTimeout(() => {
                                window.location.href = '/profile';
                            }, 3000);
                        } else if (status === 'failed') {
                            clearInterval(checkStatus);
                            document.querySelector('.success-icon').style.background = '#ef4444';
                            document.querySelector('.success-icon').textContent = '✕';
                            document.querySelector('h1').textContent = 'Pembayaran Gagal';
                            document.querySelector('.payment-status').textContent = 
                                'Pembayaran tidak berhasil diproses. Silakan coba lagi.';
                            document.querySelector('.loading').style.display = 'none';
                        }
                    }
                    
                    if (attempts >= maxAttempts) {
                        clearInterval(checkStatus);
                        document.querySelector('.loading').style.display = 'none';
                        document.querySelector('.payment-status').textContent = 
                            'Pembayaran masih dalam proses. Silakan cek saldo Anda nanti.';
                    }
                    
                } catch (error) {
                    console.error('Error checking status:', error);
                }
            }, 1000); // Check every second
        }
    </script>
</body>
</html>