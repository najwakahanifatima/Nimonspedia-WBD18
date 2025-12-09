<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - Seller</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/components/analytics-card.css">
    <link rel="stylesheet" href="/public/css/seller/dashboard.css">
    <link rel="stylesheet" href="/public/css/global.css">
    <script src="/public/javascript/checkAuth.js"></script>
</head>
<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>

    <div class="container">
        <div id="loading" class="loading">
            <p>Loading dashboard...</p>
        </div>

        <div id="content" style="display: none;">
            <!-- Store Info with Logo -->
            <div class="store-info">
                <div class="store-header">
                    <div class="store-logo-container" id="storeLogoContainer">
                        <div class="store-logo-placeholder">
                            🏪
                        </div>
                    </div>
                    <div class="store-details">
                        <h2 class="store-name" id="storeName">Loading...</h2>
                        <p class="store-description" id="storeDescription">Loading...</p>
                        <p class="store-owner"><strong>Owner:</strong> <span id="ownerName">Loading...</span></p>
                    </div>
                </div>
            </div>

            <!-- Stats Cards -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">📦</div>
                    <div class="stat-content">
                        <h3>Total Produk</h3>
                        <div class="value" id="totalProducts">-</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">⏳</div>
                    <div class="stat-content">
                        <h3>Pending Orders</h3>
                        <div class="value" id="pendingOrders">-</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">⚠️</div>
                    <div class="stat-content">
                        <h3>Stok Menipis</h3>
                        <div class="value" id="lowStock">-</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">💰</div>
                    <div class="stat-content">
                        <h3>Total Pendapatan</h3>
                        <div class="value" id="totalRevenue">-</div>
                    </div>
                </div>
            </div>

            <?php include __DIR__ . '/../seller/components/analytics-card.php'; ?>

            <!-- Quick Actions -->
            <div class="actions">
                <div class="action-card">
                    <div class="action-icon">🛍️</div>
                    <h3>Kelola Produk</h3>
                    <p>Tambah, edit, atau hapus produk di toko Anda</p>
                    <a href="/seller/products" class="btn">Kelola Produk</a>
                </div>
                <div class="action-card">
                    <div class="action-icon">📦</div>
                    <h3>Lihat Orders</h3>
                    <p>Kelola pesanan yang masuk</p>
                    <a href="/seller/orders" class="btn">Lihat Orders</a>
                </div>
                <div class="action-card">
                    <div class="action-icon">➕</div>
                    <h3>Tambah Produk</h3>
                    <p>Tambahkan produk baru ke toko</p>
                    <a href="/seller/products/add" class="btn">Tambah Produk</a>
                </div>
                <div class="action-card">
                    <div class="action-icon">🔔</div>
                    <h3>Kelola Notifikasi</h3>
                    <p>Atur preferensi push notification</p>
                    <button onclick="openNotificationModal()" class="btn">Kelola Notifikasi</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Notification Settings Modal -->
    <div id="notificationModal" class="notification-modal" style="display: none;">
        <div class="notification-modal-content">
            <div class="notification-modal-header">
                <h2>Pengaturan Push Notification</h2>
                <button class="close-modal" onclick="closeNotificationModal()">&times;</button>
            </div>
            <div class="notification-modal-body">
                <p style="color: #666; margin-bottom: 1rem;">Terima notifikasi real-time untuk chat, lelang, dan pesanan</p>

                <div id="notificationStatus"></div>

                <div id="notificationActions" style="margin-top: 1rem;">
                    <button id="btnSubscribe" class="btn btn-primary" onclick="handleSubscribe()">
                        Aktifkan Notifikasi
                    </button>
                    <button id="btnUnsubscribe" class="btn btn-danger" onclick="handleUnsubscribe()" style="display: none;">
                        Nonaktifkan Notifikasi
                    </button>
                    <button id="btnShowSettings" class="btn btn-secondary" onclick="toggleSettings()" style="display: none;">
                        Pengaturan
                    </button>
                </div>

                <div id="preferencesPanel" class="preferences-panel" style="display: none; margin-top: 1.5rem;">
                    <h4 style="margin-bottom: 1rem; font-size: 1rem;">Preferensi Notifikasi</h4>

                    <div class="preference-item">
                        <label>
                            <input type="checkbox" id="chatEnabled" onchange="updatePreference('chat_enabled', this.checked)">
                            <span>Notifikasi Chat</span>
                        </label>
                        <p>Terima notifikasi saat ada pesan baru</p>
                    </div>

                    <div class="preference-item">
                        <label>
                            <input type="checkbox" id="auctionEnabled" onchange="updatePreference('auction_enabled', this.checked)">
                            <span>Notifikasi Lelang</span>
                        </label>
                        <p>Terima notifikasi tentang bid, kemenangan, dan lelang yang akan berakhir</p>
                    </div>

                    <div class="preference-item">
                        <label>
                            <input type="checkbox" id="orderEnabled" onchange="updatePreference('order_enabled', this.checked)">
                            <span>Notifikasi Pesanan</span>
                        </label>
                        <p>Terima notifikasi tentang status pesanan</p>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="/public/javascript/seller/dashboard.js"></script>
    <script type="module" src="/public/javascript/components/analytics-card.js"></script>

    <script>
        // Push Notification Functions
        const VAPID_PUBLIC_KEY = '<?php echo $_ENV["VITE_VAPID_PUBLIC_KEY"] ?? $_SERVER["VITE_VAPID_PUBLIC_KEY"] ?? ""; ?>';
        let isSubscribed = false;
        let preferences = {
            chat_enabled: true,
            auction_enabled: true,
            order_enabled: true
        };

        function openNotificationModal() {
            document.getElementById('notificationModal').style.display = 'block';
            initPushNotifications();
        }

        function closeNotificationModal() {
            document.getElementById('notificationModal').style.display = 'none';
        }

        // Close modal when clicking outside
        window.onclick = function(event) {
            const modal = document.getElementById('notificationModal');
            if (event.target == modal) {
                closeNotificationModal();
            }
        }

        function urlBase64ToUint8Array(base64String) {
            const padding = '='.repeat((4 - base64String.length % 4) % 4);
            const base64 = (base64String + padding)
                .replace(/-/g, '+')
                .replace(/_/g, '/');

            const rawData = window.atob(base64);
            const outputArray = new Uint8Array(rawData.length);

            for (let i = 0; i < rawData.length; ++i) {
                outputArray[i] = rawData.charCodeAt(i);
            }
            return outputArray;
        }

        async function initPushNotifications() {
            const statusDiv = document.getElementById('notificationStatus');

            // Check browser support
            if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
                statusDiv.innerHTML = '<p style="color: #666;">Browser Anda tidak mendukung push notification</p>';
                document.getElementById('notificationActions').style.display = 'none';
                return;
            }

            // Check permission status
            if (Notification.permission === 'denied') {
                statusDiv.innerHTML = '<div class="notification-alert"><strong>Izin notifikasi diblokir.</strong><br>Silakan aktifkan notifikasi di pengaturan browser Anda.</div>';
                document.getElementById('btnSubscribe').disabled = true;
                return;
            }

            // Check subscription status
            try {
                const registration = await navigator.serviceWorker.ready;
                const subscription = await registration.pushManager.getSubscription();

                if (subscription) {
                    isSubscribed = true;
                    await loadPreferences();
                    updateUI();
                } else {
                    isSubscribed = false;
                    updateUI();
                }
            } catch (error) {
                console.error('Error checking subscription:', error);
            }
        }

        async function handleSubscribe() {
            try {
                document.getElementById('btnSubscribe').disabled = true;
                document.getElementById('btnSubscribe').textContent = 'Memproses...';

                // Request permission
                const permission = await Notification.requestPermission();
                if (permission !== 'granted') {
                    alert('Izin notifikasi ditolak');
                    document.getElementById('btnSubscribe').disabled = false;
                    document.getElementById('btnSubscribe').textContent = 'Aktifkan Notifikasi';
                    return;
                }

                // Register service worker
                const registration = await navigator.serviceWorker.register('/service-worker.js');
                await navigator.serviceWorker.ready;

                // Subscribe to push
                const convertedVapidKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: convertedVapidKey,
                });

                // Send subscription to server
                const response = await fetch('/api/push/subscribe', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        subscription: subscription.toJSON(),
                    }),
                });

                const result = await response.json();
                if (result.success) {
                    isSubscribed = true;
                    await loadPreferences();
                    updateUI();
                    alert('Berhasil berlangganan notifikasi push');
                } else {
                    alert('Gagal berlangganan: ' + result.message);
                }
            } catch (error) {
                console.error('Subscribe error:', error);
                alert('Gagal berlangganan notifikasi push');
            } finally {
                document.getElementById('btnSubscribe').disabled = false;
                document.getElementById('btnSubscribe').textContent = 'Aktifkan Notifikasi';
            }
        }

        async function handleUnsubscribe() {
            try {
                document.getElementById('btnUnsubscribe').disabled = true;
                document.getElementById('btnUnsubscribe').textContent = 'Memproses...';

                const registration = await navigator.serviceWorker.ready;
                const subscription = await registration.pushManager.getSubscription();

                if (subscription) {
                    await subscription.unsubscribe();

                    await fetch('/api/push/unsubscribe', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            endpoint: subscription.endpoint,
                        }),
                    });
                }

                isSubscribed = false;
                updateUI();
                alert('Berhasil berhenti langganan notifikasi push');
            } catch (error) {
                console.error('Unsubscribe error:', error);
                alert('Gagal berhenti langganan');
            } finally {
                document.getElementById('btnUnsubscribe').disabled = false;
                document.getElementById('btnUnsubscribe').textContent = 'Nonaktifkan Notifikasi';
            }
        }

        async function loadPreferences() {
            try {
                const response = await fetch('/api/push/preferences');
                const result = await response.json();
                if (result.success) {
                    preferences = result.data;
                    document.getElementById('chatEnabled').checked = preferences.chat_enabled;
                    document.getElementById('auctionEnabled').checked = preferences.auction_enabled;
                    document.getElementById('orderEnabled').checked = preferences.order_enabled;
                }
            } catch (error) {
                console.error('Error loading preferences:', error);
            }
        }

        async function updatePreference(key, value) {
            try {
                preferences[key] = value;

                const response = await fetch('/api/push/preferences', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(preferences),
                });

                const result = await response.json();
                if (!result.success) {
                    alert('Gagal memperbarui preferensi');
                    // Revert checkbox
                    document.getElementById(key.replace('_enabled', 'Enabled')).checked = !value;
                }
            } catch (error) {
                console.error('Error updating preference:', error);
                alert('Gagal memperbarui preferensi');
            }
        }

        function toggleSettings() {
            const panel = document.getElementById('preferencesPanel');
            panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
        }

        function updateUI() {
            const btnSubscribe = document.getElementById('btnSubscribe');
            const btnUnsubscribe = document.getElementById('btnUnsubscribe');
            const btnShowSettings = document.getElementById('btnShowSettings');

            if (isSubscribed) {
                btnSubscribe.style.display = 'none';
                btnUnsubscribe.style.display = 'inline-block';
                btnShowSettings.style.display = 'inline-block';
            } else {
                btnSubscribe.style.display = 'inline-block';
                btnUnsubscribe.style.display = 'none';
                btnShowSettings.style.display = 'none';
                document.getElementById('preferencesPanel').style.display = 'none';
            }
        }
    </script>
</body>
</html>