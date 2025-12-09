<?php
/**
 * Push Notification Test Script
 *
 * This script helps you test the sendToUser function and verify push notifications are working.
 *
 * Usage:
 * 1. Configure the test settings below
 * 2. Run: php test-push-notification.php
 * 3. Check the output and your browser for notifications
 */

require_once __DIR__ . '/app/helper/PushNotificationHelper.php';
require_once __DIR__ . '/app/model/Database.php';

// ========================
// TEST CONFIGURATION
// ========================
$TEST_USER_ID = 12; // Change this to your test user ID
$TEST_NOTIFICATION_TYPE = 'auction'; // Options: 'chat', 'auction', 'order'

// ========================
// COLORS FOR OUTPUT
// ========================
class Colors {
    public static $GREEN = "\033[0;32m";
    public static $RED = "\033[0;31m";
    public static $YELLOW = "\033[1;33m";
    public static $BLUE = "\033[0;34m";
    public static $NC = "\033[0m"; // No Color
}

function printHeader($text) {
    echo "\n" . Colors::$BLUE . "========================================" . Colors::$NC . "\n";
    echo Colors::$BLUE . $text . Colors::$NC . "\n";
    echo Colors::$BLUE . "========================================" . Colors::$NC . "\n\n";
}

function printSuccess($text) {
    echo Colors::$GREEN . "✓ " . $text . Colors::$NC . "\n";
}

function printError($text) {
    echo Colors::$RED . "✗ " . $text . Colors::$NC . "\n";
}

function printWarning($text) {
    echo Colors::$YELLOW . "⚠ " . $text . Colors::$NC . "\n";
}

function printInfo($text) {
    echo "  " . $text . "\n";
}

// ========================
// STEP 1: Check Environment
// ========================
printHeader("STEP 1: Checking Environment Variables");

$vapidPublic = getenv('VAPID_PUBLIC_KEY') ?: getenv('VITE_VAPID_PUBLIC_KEY');
$vapidPrivate = getenv('VAPID_PRIVATE_KEY');
$vapidSubject = getenv('VAPID_SUBJECT');

if ($vapidPublic && $vapidPrivate) {
    printSuccess("VAPID keys are configured");
    printInfo("Public Key: " . substr($vapidPublic, 0, 20) . "...");
    printInfo("Private Key: " . substr($vapidPrivate, 0, 20) . "...");
    printInfo("Subject: " . ($vapidSubject ?: 'Not set (using default)'));
} else {
    printError("VAPID keys are NOT configured!");
    printWarning("Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in your environment");
    printInfo("Generate keys: npm install -g web-push && web-push generate-vapid-keys");
    exit(1);
}

// ========================
// STEP 2: Check Database Connection
// ========================
printHeader("STEP 2: Checking Database Connection");

try {
    $db = new Database();
    $pdo = $db->connect();
    printSuccess("Database connection successful");
} catch (Exception $e) {
    printError("Database connection failed: " . $e->getMessage());
    exit(1);
}

// ========================
// STEP 3: Check User Subscriptions
// ========================
printHeader("STEP 3: Checking User Subscriptions (User ID: $TEST_USER_ID)");

$stmt = $pdo->prepare('SELECT * FROM push_subscriptions WHERE user_id = ?');
$stmt->execute([$TEST_USER_ID]);
$subscriptions = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($subscriptions)) {
    printError("No push subscriptions found for user $TEST_USER_ID");
    printWarning("User needs to subscribe to push notifications via the frontend");
    printInfo("Steps to subscribe:");
    printInfo("1. Open the app in browser");
    printInfo("2. Allow notification permission when prompted");
    printInfo("3. Go to Profile/Settings and enable notifications");
    exit(1);
} else {
    printSuccess("Found " . count($subscriptions) . " subscription(s) for user $TEST_USER_ID");
    foreach ($subscriptions as $index => $sub) {
        printInfo("Subscription " . ($index + 1) . ":");
        printInfo("  - ID: " . $sub['subscription_id']);
        printInfo("  - Endpoint: " . substr($sub['endpoint'], 0, 50) . "...");
        printInfo("  - Created: " . $sub['created_at']);
    }
}

// ========================
// STEP 4: Check User Preferences
// ========================
printHeader("STEP 4: Checking User Preferences");

$stmt = $pdo->prepare('SELECT * FROM push_preferences WHERE user_id = ?');
$stmt->execute([$TEST_USER_ID]);
$preferences = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$preferences) {
    printWarning("No preferences set for user $TEST_USER_ID (defaults to all enabled)");
    $chatEnabled = true;
    $auctionEnabled = true;
    $orderEnabled = true;
} else {
    $chatEnabled = (bool)$preferences['chat_enabled'];
    $auctionEnabled = (bool)$preferences['auction_enabled'];
    $orderEnabled = (bool)$preferences['order_enabled'];

    printSuccess("User preferences found");
    printInfo("Chat notifications: " . ($chatEnabled ? "ENABLED" : "DISABLED"));
    printInfo("Auction notifications: " . ($auctionEnabled ? "ENABLED" : "DISABLED"));
    printInfo("Order notifications: " . ($orderEnabled ? "ENABLED" : "DISABLED"));
}

// Check if the test notification type is enabled
$isTypeEnabled = false;
switch ($TEST_NOTIFICATION_TYPE) {
    case 'chat':
        $isTypeEnabled = $chatEnabled;
        break;
    case 'auction':
        $isTypeEnabled = $auctionEnabled;
        break;
    case 'order':
        $isTypeEnabled = $orderEnabled;
        break;
}

if (!$isTypeEnabled) {
    printError("Notification type '$TEST_NOTIFICATION_TYPE' is DISABLED for this user");
    printWarning("The notification will not be sent. Enable it in user preferences.");
    exit(1);
}

// ========================
// STEP 5: Create Test Payload
// ========================
printHeader("STEP 5: Creating Test Notification Payload");

$payload = null;
switch ($TEST_NOTIFICATION_TYPE) {
    case 'chat':
        $payload = PushNotificationHelper::createChatNotification(
            'Test Sender',
            'Hello! This is a test push notification from the test script. If you see this, push notifications are working! 🎉',
            1,
            $TEST_USER_ID
        );
        printSuccess("Created chat notification payload");
        break;

    case 'auction':
        $payload = PushNotificationHelper::createOutbidNotification(
            'Test Product',
            150000,
            1
        );
        printSuccess("Created auction notification payload");
        break;

    case 'order':
        $payload = PushNotificationHelper::createOrderNotification(
            'approved',
            1,
            'This is a test order notification'
        );
        printSuccess("Created order notification payload");
        break;

    default:
        printError("Invalid notification type: $TEST_NOTIFICATION_TYPE");
        exit(1);
}

printInfo("Payload:");
printInfo(json_encode($payload, JSON_PRETTY_PRINT));

// ========================
// STEP 6: Send Notification
// ========================
printHeader("STEP 6: Sending Push Notification");

try {
    $pushHelper = new PushNotificationHelper();
    $result = $pushHelper->sendToUser($TEST_USER_ID, $payload, $TEST_NOTIFICATION_TYPE);

    if ($result) {
        printSuccess("Push notification sent successfully!");
        printInfo("Check your browser for the notification.");
        printInfo("If you don't see it, check:");
        printInfo("1. Browser notification permission is granted");
        printInfo("2. Service worker is active (DevTools > Application > Service Workers)");
        printInfo("3. You're not on the page that the notification links to (some browsers hide them)");
    } else {
        printError("Failed to send push notification");
        printWarning("Check PHP error logs for details");
        printInfo("Common issues:");
        printInfo("1. VAPID keys mismatch between frontend and backend");
        printInfo("2. Subscription endpoint is invalid or expired");
        printInfo("3. Network connectivity issues");
    }
} catch (Exception $e) {
    printError("Exception occurred: " . $e->getMessage());
    printInfo("Stack trace:");
    printInfo($e->getTraceAsString());
}

// ========================
// STEP 7: Verification
// ========================
printHeader("STEP 7: Verification Summary");

if ($result) {
    printSuccess("All checks passed!");
    echo "\n";
    printInfo("Next steps:");
    printInfo("1. Check your browser for the notification");
    printInfo("2. Click the notification to verify it navigates correctly");
    printInfo("3. Try testing different notification types (chat, auction, order)");
    echo "\n";
    printInfo("To test other notification types, edit this file and change:");
    printInfo("  \$TEST_NOTIFICATION_TYPE = '$TEST_NOTIFICATION_TYPE'; // Change to 'chat', 'auction', or 'order'");
} else {
    printError("Tests failed!");
    echo "\n";
    printInfo("Troubleshooting:");
    printInfo("1. Check PHP error logs: tail -f /path/to/php/error.log");
    printInfo("2. Verify VAPID keys match in frontend and backend");
    printInfo("3. Ensure user has subscribed via the frontend");
    printInfo("4. Check browser console for errors");
}

echo "\n";
