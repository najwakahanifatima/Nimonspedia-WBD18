<?php
require_once __DIR__ . '/../../../bootstrap.php';
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profil | Nimonspedia</title>
    <link rel="icon" href="/public/img/favicon.svg">
    <link rel="stylesheet" href="/public/css/login.css">
    <link rel="stylesheet" href="/public/css/profil.css">
    <link rel="stylesheet" href="/public/css/global.css">
    <script src="/public/javascript/checkAuth.js"></script>
    <style>
        .notification-settings {
            margin-top: 1.5rem;
            padding-top: 1.5rem;
            border-top: 1px solid #e0e0e0;
        }
        .notification-settings h3 {
            margin-bottom: 0.5rem;
            font-size: 1.1rem;
            color: #333;
        }
        .notification-settings p {
            color: #666;
            font-size: 0.9rem;
            margin-bottom: 1rem;
        }
        .notification-alert {
            padding: 0.75rem;
            background-color: #fff3cd;
            border: 1px solid #ffc107;
            border-radius: 4px;
            margin-bottom: 1rem;
            font-size: 0.9rem;
        }
        .notification-settings button {
            padding: 0.6rem 1.2rem;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-weight: 500;
            font-size: 0.95rem;
            margin-right: 0.5rem;
        }
        .btn-enable {
            background-color: #28a745;
            color: white;
        }
        .btn-disable {
            background-color: #dc3545;
            color: white;
        }
        .btn-secondary {
            background-color: transparent;
            color: #007bff;
            border: 1px solid #007bff;
        }
        .notification-settings button:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }
        .preferences-panel {
            padding: 1rem;
            background-color: #f8f9fa;
            border-radius: 4px;
            border: 1px solid #dee2e6;
            margin-top: 1rem;
        }
        .preference-item {
            margin-bottom: 0.75rem;
        }
        .preference-item label {
            display: flex;
            align-items: center;
            cursor: pointer;
        }
        .preference-item input[type="checkbox"] {
            margin-right: 0.5rem;
            cursor: pointer;
        }
        .preference-item p {
            margin-left: 1.5rem;
            font-size: 0.85rem;
            color: #666;
            margin-top: 0.25rem;
            margin-bottom: 0;
        }
    </style>
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    <div class="login-bg"></div>
    <div class="login-center">
        <div class="profile-card">
            <div class="profile-title">Profil</div>
            <div class="profile-row">
                <span class="profile-label">Nama</span>
                <span class="profile-value" id="profileName">...</span>
            </div>
            <div class="profile-row">
                <span class="profile-label">Email</span>
                <span class="profile-value" id="profileEmail">...</span>
            </div>
            <div class="profile-row">
                <span class="profile-label">Alamat</span>
                <span class="profile-value" id="profileAddress">...</span>
            </div>

            <div class="profile-actions">
                <button class="Edit-Profile" onclick="window.location.href='/edit-profile'">Edit Profil</button>
                <button class="Change-Password" onclick="window.location.href='/change-password'">Ganti Password</button>
            </div>

            <!-- Push Notification Settings -->
            <div class="notification-settings" id="notificationSettings">
                <h3>Push Notifications</h3>
                <p>Terima notifikasi real-time untuk chat, lelang, dan pesanan</p>

                <div id="notificationStatus"></div>

                <div id="notificationActions">
                    <button id="btnSubscribe" class="btn-enable" onclick="handleSubscribe()">
                        Aktifkan Notifikasi
                    </button>
                    <button id="btnUnsubscribe" class="btn-disable" onclick="handleUnsubscribe()" style="display: none;">
                        Nonaktifkan Notifikasi
                    </button>
                    <button id="btnShowSettings" class="btn-secondary" onclick="toggleSettings()" style="display: none;">
                        Pengaturan
                    </button>
                </div>

                <div id="preferencesPanel" class="preferences-panel" style="display: none;">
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

                    <button class="btn-secondary" onclick="toggleSettings()" style="margin-top: 0.5rem;">
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    </div>
    <script>
        checkAuth({
            requireAuth: true,
            allowedRoles: ['BUYER'],
            redirectIfNotAuth: '/explore',
            onSuccess: function(data) {
                document.getElementById('profileName').textContent = data.user.name;
                document.getElementById('profileEmail').textContent = data.user.email;
                document.getElementById('profileAddress').textContent = data.user.address || '-';

                // Initialize push notifications
                initPushNotifications();
            }
        });

        // Push Notification Functions
        const VAPID_PUBLIC_KEY = '<?php echo $_ENV["VITE_VAPID_PUBLIC_KEY"] ?? $_SERVER["VITE_VAPID_PUBLIC_KEY"] ?? ""; ?>';
        let isSubscribed = false;
        let preferences = {
            chat_enabled: true,
            auction_enabled: true,
            order_enabled: true
        };

        function urlBase64ToUint8Array(base64String) {
            if (!base64String || base64String.trim() === '') {
                throw new Error('VAPID key is empty');
            }

            const padding = '='.repeat((4 - base64String.length % 4) % 4);
            const base64 = (base64String + padding)
                .replace(/-/g, '+')
                .replace(/_/g, '/');

            const rawData = window.atob(base64);
            const outputArray = new Uint8Array(rawData.length);

            for (let i = 0; i < rawData.length; ++i) {
                outputArray[i] = rawData.charCodeAt(i);
            }

            console.log('[DEBUG] Uint8Array length:', outputArray.length);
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

                console.log("[DEBUG] Step 1: Requesting notification permission...");
                // Request permission
                const permission = await Notification.requestPermission();
                console.log("[DEBUG] Permission result:", permission);
                if (permission !== 'granted') {
                    alert('Izin notifikasi ditolak');
                    document.getElementById('btnSubscribe').disabled = false;
                    document.getElementById('btnSubscribe').textContent = 'Aktifkan Notifikasi';
                    return;
                }

                console.log("[DEBUG] Step 2: Registering service worker...");
                // Register service worker
                const registration = await navigator.serviceWorker.register('/service-worker.js');
                await navigator.serviceWorker.ready;

                console.log("[DEBUG] VAPID PUBLIC KEY: ", VAPID_PUBLIC_KEY);
                // Subscribe to push
                const convertedVapidKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
                console.log("[DEBUG] Converted key length: ", convertedVapidKey.length);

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
                console.error('[ERROR] Subscribe error:', error);
                alert('Gagal berlangganan notifikasi push: ' + error.message);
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

                console.log(preferences);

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

        setTimeout(() => {
            if (!isSubscribed && Notification.permission === 'default' && !localStorage.getItem('push_notification_prompt_shown')) {
                const shouldAsk = confirm('Aktifkan notifikasi push untuk mendapatkan update real-time tentang chat, lelang, dan pesanan Anda?');
                if (shouldAsk) {
                    handleSubscribe();
                }
                localStorage.setItem('push_notification_prompt_shown', 'true');
            }
        }, 3000);
    </script>
</body>
</html>