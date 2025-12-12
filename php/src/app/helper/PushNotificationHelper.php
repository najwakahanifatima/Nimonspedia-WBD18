<?php
require_once __DIR__ . '/../model/Database.php';
require_once __DIR__ . '/../../../vendor/autoload.php';

use Minishlink\WebPush\WebPush;
use Minishlink\WebPush\Subscription;

class PushNotificationHelper {
    private $pdo;
    private $webPush;

    public function __construct() {
        $db = new Database();
        $this->pdo = $db->connect();

        // Initialize WebPush with VAPID keys
        $vapidPublicKey = getenv('VAPID_PUBLIC_KEY') ?: getenv('VITE_VAPID_PUBLIC_KEY');
        $vapidPrivateKey = getenv('VAPID_PRIVATE_KEY');

        if (!$vapidPublicKey || !$vapidPrivateKey) {
            error_log('WARNING: VAPID keys not set. Push notifications will not work.');
            return;
        }

        $this->webPush = new WebPush([
            'VAPID' => [
                'subject' => getenv('VAPID_SUBJECT') ?: 'mailto:admin@example.com',
                'publicKey' => $vapidPublicKey,
                'privateKey' => $vapidPrivateKey,
            ]
        ]);
    }

    // Send push notification to a specific user
    public function sendToUser(int $userId, array $payload, string $notificationType = 'chat'): bool {
        // Check if user has this notification type enabled
        if (!$this->isNotificationEnabled($userId, $notificationType)) {
            error_log("Push notification disabled for user $userId, type: $notificationType");
            return false;
        }

        // Get all subscriptions for this user
        $subscriptions = $this->getUserSubscriptions($userId);

        if (empty($subscriptions)) {
            error_log("No push subscriptions found for user $userId");
            return false;
        }

        $success = false;
        foreach ($subscriptions as $sub) {
            try {
                $subscription = Subscription::create([
                    'endpoint' => $sub['endpoint'],
                    'keys' => [
                        'p256dh' => $sub['p256dh_key'],
                        'auth' => $sub['auth_key']
                    ]
                ]);

                $result = $this->webPush->sendOneNotification(
                    $subscription,
                    json_encode($payload),
                    ['urgency' => 'normal']
                );

                if ($result->isSuccess()) {
                    $success = true;
                } else {
                    error_log("Push notification failed: " . $result->getReason());

                    // If subscription is expired or invalid, remove it
                    if ($result->isSubscriptionExpired()) {
                        $this->removeSubscription($sub['subscription_id']);
                    }
                }
            } catch (Exception $e) {
                error_log("Push notification error: " . $e->getMessage());
            }
        }

        return $success;
    }

    // Send push notification to multiple users
    public function sendToMultipleUsers(array $userIds, array $payload, string $notificationType = 'chat'): void {
        foreach ($userIds as $userId) {
            $this->sendToUser($userId, $payload, $notificationType);
        }
    }

    // Get all subscriptions for a user
    private function getUserSubscriptions(int $userId): array {
        $stmt = $this->pdo->prepare('
            SELECT subscription_id, endpoint, p256dh_key, auth_key
            FROM push_subscriptions
            WHERE user_id = ?
        ');
        $stmt->execute([$userId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Check if notification type is enabled for user
    private function isNotificationEnabled(int $userId, string $notificationType): bool {
        $stmt = $this->pdo->prepare('
            SELECT chat_enabled, auction_enabled, order_enabled
            FROM push_preferences
            WHERE user_id = ?
        ');
        $stmt->execute([$userId]);
        $prefs = $stmt->fetch(PDO::FETCH_ASSOC);

        // Default to enabled if no preferences set
        if (!$prefs) {
            return true;
        }

        switch ($notificationType) {
            case 'chat':
                return (bool)$prefs['chat_enabled'];
            case 'auction':
                return (bool)$prefs['auction_enabled'];
            case 'order':
                return (bool)$prefs['order_enabled'];
            default:
                return true;
        }
    }

    // Remove expired or invalid subscription
    private function removeSubscription(int $subscriptionId): void {
        $stmt = $this->pdo->prepare('DELETE FROM push_subscriptions WHERE subscription_id = ?');
        $stmt->execute([$subscriptionId]);
        error_log("Removed expired subscription: $subscriptionId");
    }

    // Create chat notification payload
    public static function createChatNotification(string $senderName, string $message, int $storeId, int $buyerId): array {
        // Truncate long messages
        $truncatedMessage = mb_strlen($message) > 100 ? mb_substr($message, 0, 100) . '...' : $message;

        return [
            'type' => 'chat',
            'title' => "Pesan dari $senderName",
            'body' => $truncatedMessage,
            'icon' => '/icon.png',
            'badge' => '/badge.png',
            'data' => [
                'url' => "/chat",
                'storeId' => $storeId,
                'buyerId' => $buyerId
            ]
        ];
    }

    // Create auction outbid notification payload
    public static function createOutbidNotification(string $productName, int $newBidAmount, int $auctionId): array {
        return [
            'type' => 'auction_outbid',
            'title' => 'Anda telah di-outbid!',
            'body' => "Bid Anda untuk \"$productName\" telah dilampaui dengan bid Rp " . number_format($newBidAmount, 0, ',', '.'),
            'icon' => '/icon.png',
            'badge' => '/badge.png',
            'data' => [
                'url' => "/auctions",
                'auctionId' => $auctionId
            ]
        ];
    }

    // Create auction win notification payload
    public static function createAuctionWinNotification(string $productName, int $winAmount, int $auctionId): array {
        return [
            'type' => 'auction_win',
            'title' => 'Selamat! Anda memenangkan lelang!',
            'body' => "Anda memenangkan lelang \"$productName\" dengan bid Rp " . number_format($winAmount, 0, ',', '.'),
            'icon' => '/icon.png',
            'badge' => '/badge.png',
            'data' => [
                'url' => "/order-history",
                'auctionId' => $auctionId
            ]
        ];
    }

    // Create auction ending soon notification payload
    public static function createAuctionEndingSoonNotification(string $productName, int $minutesLeft, int $auctionId): array {
        return [
            'type' => 'auction_ending_soon',
            'title' => 'Lelang akan segera berakhir!',
            'body' => "Lelang \"$productName\" akan berakhir dalam kurang dari $minutesLeft menit!",
            'icon' => '/icon.png',
            'badge' => '/badge.png',
            'data' => [
                'url' => "/auctions",
                'auctionId' => $auctionId
            ]
        ];
    }

    // Create auction started notification payload
    public static function createAuctionStartedNotification(string $productName, int $auctionId): array {
        return [
            'type' => 'auction_started',
            'title' => 'Lelang Dimulai!',
            'body' => "Lelang \"$productName\" baru saja dimulai. Ayo ikut menawar!",
            'icon' => '/icon.png',
            'badge' => '/badge.png',
            'data' => [
                'url' => "/auctions",
                'auctionId' => $auctionId
            ]
        ];
    }

    // Create order status notification payload
    public static function createOrderNotification(string $status, int $orderId, ?string $additionalInfo = null): array {
        $statusMessages = [
            'approved' => [
                'title' => 'Pesanan Disetujui',
                'body' => 'Pesanan #' . $orderId . ' telah disetujui oleh penjual'
            ],
            'rejected' => [
                'title' => 'Pesanan Ditolak',
                'body' => 'Pesanan #' . $orderId . ' ditolak' . ($additionalInfo ? ": $additionalInfo" : '')
            ],
            'on_delivery' => [
                'title' => 'Pesanan Dikirim',
                'body' => 'Pesanan #' . $orderId . ' sedang dalam pengiriman' . ($additionalInfo ? ". Estimasi: $additionalInfo" : '')
            ],
            'received' => [
                'title' => 'Pesanan Diterima',
                'body' => 'Pesanan #' . $orderId . ' telah diterima'
            ]
        ];

        $message = $statusMessages[$status] ?? [
            'title' => 'Update Pesanan',
            'body' => 'Pesanan #' . $orderId . ' telah diperbarui'
        ];

        return [
            'type' => 'order',
            'title' => $message['title'],
            'body' => $message['body'],
            'icon' => '/icon.png',
            'badge' => '/badge.png',
            'data' => [
                'url' => "/order-history",
                'orderId' => $orderId,
                'status' => $status
            ]
        ];
    }
}
