<?php
/**
 * Push Notification Database Verification Script
 *
 * This script checks the database for push notification related data
 * and helps diagnose common issues.
 *
 * Usage: php check-push-database.php [user_id]
 */

require_once __DIR__ . '/app/model/Database.php';

// Get user ID from command line argument
$checkUserId = isset($argv[1]) ? (int)$argv[1] : null;

// Colors for output
class Colors {
    public static $GREEN = "\033[0;32m";
    public static $RED = "\033[0;31m";
    public static $YELLOW = "\033[1;33m";
    public static $BLUE = "\033[0;34m";
    public static $CYAN = "\033[0;36m";
    public static $NC = "\033[0m";
}

function printHeader($text) {
    echo "\n" . Colors::$BLUE . str_repeat("=", 60) . Colors::$NC . "\n";
    echo Colors::$BLUE . $text . Colors::$NC . "\n";
    echo Colors::$BLUE . str_repeat("=", 60) . Colors::$NC . "\n\n";
}

function printSubHeader($text) {
    echo "\n" . Colors::$CYAN . $text . Colors::$NC . "\n";
    echo Colors::$CYAN . str_repeat("-", 60) . Colors::$NC . "\n";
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

function printInfo($text, $indent = 2) {
    echo str_repeat(" ", $indent) . $text . "\n";
}

function printTable($headers, $rows) {
    if (empty($rows)) {
        printWarning("No data found");
        return;
    }

    // Calculate column widths
    $widths = [];
    foreach ($headers as $key => $header) {
        $widths[$key] = max(
            strlen($header),
            max(array_map(function($row) use ($key) {
                return strlen((string)($row[$key] ?? ''));
            }, $rows))
        );
    }

    // Print header
    echo "\n";
    foreach ($headers as $key => $header) {
        echo "| " . str_pad($header, $widths[$key]) . " ";
    }
    echo "|\n";

    // Print separator
    foreach ($widths as $width) {
        echo "|" . str_repeat("-", $width + 2);
    }
    echo "|\n";

    // Print rows
    foreach ($rows as $row) {
        foreach ($headers as $key => $header) {
            $value = $row[$key] ?? '';
            if (strlen($value) > 50) {
                $value = substr($value, 0, 47) . '...';
            }
            echo "| " . str_pad($value, $widths[$key]) . " ";
        }
        echo "|\n";
    }
    echo "\n";
}

// Connect to database
try {
    $db = new Database();
    $pdo = $db->connect();
    printSuccess("Database connection successful");
} catch (Exception $e) {
    printError("Database connection failed: " . $e->getMessage());
    exit(1);
}

printHeader("PUSH NOTIFICATION DATABASE CHECKER");

// ========================
// Check if tables exist
// ========================
printSubHeader("1. Checking Database Tables");

$requiredTables = ['push_subscriptions', 'push_preferences', 'user'];
$existingTables = [];

foreach ($requiredTables as $table) {
    $stmt = $pdo->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table')");
    $exists = $stmt->fetchColumn();
    if ($exists) {
        $existingTables[] = $table;
        printSuccess("Table '$table' exists");
    } else {
        printError("Table '$table' does NOT exist");
    }
}

if (count($existingTables) !== count($requiredTables)) {
    printWarning("\nSome tables are missing. Run your database migrations.");
    exit(1);
}

// ========================
// Get statistics
// ========================
printSubHeader("2. Database Statistics");

// Count total subscriptions
$stmt = $pdo->query('SELECT COUNT(*) as count FROM push_subscriptions');
$totalSubscriptions = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
printInfo("Total push subscriptions: " . Colors::$GREEN . $totalSubscriptions . Colors::$NC);

// Count unique users with subscriptions
$stmt = $pdo->query('SELECT COUNT(DISTINCT user_id) as count FROM push_subscriptions');
$usersWithSubscriptions = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
printInfo("Users with subscriptions: " . Colors::$GREEN . $usersWithSubscriptions . Colors::$NC);

// Count users with preferences
$stmt = $pdo->query('SELECT COUNT(*) as count FROM push_preferences');
$usersWithPreferences = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
printInfo("Users with preferences: " . Colors::$GREEN . $usersWithPreferences . Colors::$NC);

// Count enabled preferences
$stmt = $pdo->query('SELECT
    COUNT(CASE WHEN chat_enabled = true THEN 1 END) as chat,
    COUNT(CASE WHEN auction_enabled = true THEN 1 END) as auction,
    COUNT(CASE WHEN order_enabled = true THEN 1 END) as order
    FROM push_preferences');
$enabledCounts = $stmt->fetch(PDO::FETCH_ASSOC);
printInfo("Chat enabled: " . Colors::$GREEN . ($enabledCounts['chat'] ?? 0) . Colors::$NC);
printInfo("Auction enabled: " . Colors::$GREEN . ($enabledCounts['auction'] ?? 0) . Colors::$NC);
printInfo("Order enabled: " . Colors::$GREEN . ($enabledCounts['order'] ?? 0) . Colors::$NC);

// ========================
// List all users with subscriptions
// ========================
printSubHeader("3. Users with Push Subscriptions");

$stmt = $pdo->query('
    SELECT
        ps.user_id,
        u.name as username,
        u.email,
        COUNT(ps.subscription_id) as subscription_count,
        MAX(ps.created_at) as last_subscription
    FROM push_subscriptions ps
    LEFT JOIN "user" u ON ps.user_id = u.user_id
    GROUP BY ps.user_id, u.name, u.email
    ORDER BY ps.user_id
');
$usersWithSubs = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($usersWithSubs)) {
    printWarning("No users have subscribed to push notifications yet");
    printInfo("Users need to:");
    printInfo("1. Open the app in a browser", 4);
    printInfo("2. Allow notification permission", 4);
    printInfo("3. Subscribe via profile/settings", 4);
} else {
    printTable(
        ['user_id' => 'User ID', 'username' => 'Username', 'email' => 'Email', 'subscription_count' => 'Subs', 'last_subscription' => 'Last Subscription'],
        $usersWithSubs
    );
}

// ========================
// Check specific user (if provided)
// ========================
if ($checkUserId) {
    printSubHeader("4. Detailed Check for User ID: $checkUserId");

    // Check if user exists
    $stmt = $pdo->prepare('SELECT user_id, name as username, email FROM "user" WHERE user_id = ?');
    $stmt->execute([$checkUserId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        printError("User ID $checkUserId does NOT exist in database");
        exit(1);
    }

    printSuccess("User found: {$user['username']} ({$user['email']})");

    // Check subscriptions
    echo "\n";
    printInfo("Push Subscriptions:", 0);
    $stmt = $pdo->prepare('
        SELECT subscription_id, endpoint, created_at
        FROM push_subscriptions
        WHERE user_id = ?
    ');
    $stmt->execute([$checkUserId]);
    $subscriptions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (empty($subscriptions)) {
        printWarning("  No subscriptions found for this user");
        printInfo("  User needs to subscribe via the frontend", 4);
    } else {
        foreach ($subscriptions as $index => $sub) {
            printSuccess("  Subscription " . ($index + 1));
            printInfo("ID: {$sub['subscription_id']}", 6);
            printInfo("Endpoint: " . substr($sub['endpoint'], 0, 60) . "...", 6);
            printInfo("Created: {$sub['created_at']}", 6);
        }
    }

    // Check preferences
    echo "\n";
    printInfo("Notification Preferences:", 0);
    $stmt = $pdo->prepare('
        SELECT chat_enabled, auction_enabled, order_enabled, updated_at
        FROM push_preferences
        WHERE user_id = ?
    ');
    $stmt->execute([$checkUserId]);
    $prefs = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$prefs) {
        printWarning("  No preferences set (defaults to all enabled)");
    } else {
        $chatStatus = $prefs['chat_enabled'] ? Colors::$GREEN . "ENABLED" : Colors::$RED . "DISABLED";
        $auctionStatus = $prefs['auction_enabled'] ? Colors::$GREEN . "ENABLED" : Colors::$RED . "DISABLED";
        $orderStatus = $prefs['order_enabled'] ? Colors::$GREEN . "ENABLED" : Colors::$RED . "DISABLED";

        printInfo("  Chat: $chatStatus" . Colors::$NC, 2);
        printInfo("  Auction: $auctionStatus" . Colors::$NC, 2);
        printInfo("  Order: $orderStatus" . Colors::$NC, 2);
        printInfo("  Last updated: {$prefs['updated_at']}", 2);
    }

    // Test readiness check
    echo "\n";
    printInfo("Test Readiness:", 0);

    $hasSubscriptions = !empty($subscriptions);
    $chatEnabled = !$prefs || $prefs['chat_enabled'];
    $auctionEnabled = !$prefs || $prefs['auction_enabled'];
    $orderEnabled = !$prefs || $prefs['order_enabled'];

    if ($hasSubscriptions) {
        printSuccess("  User has active subscriptions");
    } else {
        printError("  User has NO subscriptions - cannot receive notifications");
    }

    if ($chatEnabled) {
        printSuccess("  Chat notifications: ENABLED");
        if ($hasSubscriptions) {
            printInfo("    ✓ Ready to receive chat notifications", 4);
        }
    } else {
        printWarning("  Chat notifications: DISABLED");
    }

    if ($auctionEnabled) {
        printSuccess("  Auction notifications: ENABLED");
        if ($hasSubscriptions) {
            printInfo("    ✓ Ready to receive auction notifications", 4);
        }
    } else {
        printWarning("  Auction notifications: DISABLED");
    }

    if ($orderEnabled) {
        printSuccess("  Order notifications: ENABLED");
        if ($hasSubscriptions) {
            printInfo("    ✓ Ready to receive order notifications", 4);
        }
    } else {
        printWarning("  Order notifications: DISABLED");
    }

    // Recommendations
    echo "\n";
    printInfo("Recommendations:", 0);
    if (!$hasSubscriptions) {
        printWarning("  User needs to subscribe to push notifications via the frontend");
    } else if (!$chatEnabled && !$auctionEnabled && !$orderEnabled) {
        printWarning("  All notification types are disabled. Enable at least one type.");
    } else {
        printSuccess("  User is ready to receive push notifications!");
        printInfo("  You can test by running:", 2);
        printInfo("    php test-push-notification.php", 4);
        printInfo("  Or open test-push-notification.html in browser", 4);
    }
}

// ========================
// Recent subscriptions
// ========================
printSubHeader(($checkUserId ? "5" : "4") . ". Recent Subscriptions (Last 10)");

$stmt = $pdo->query('
    SELECT
        ps.subscription_id,
        ps.user_id,
        u.name as username,
        ps.created_at
    FROM push_subscriptions ps
    LEFT JOIN "user" u ON ps.user_id = u.user_id
    ORDER BY ps.created_at DESC
    LIMIT 10
');
$recentSubs = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($recentSubs)) {
    printWarning("No subscriptions found");
} else {
    printTable(
        ['subscription_id' => 'ID', 'user_id' => 'User ID', 'username' => 'Username', 'created_at' => 'Created At'],
        $recentSubs
    );
}

// ========================
// Summary
// ========================
printSubHeader("Summary");

if ($totalSubscriptions > 0) {
    printSuccess("Database is configured correctly");
    printInfo("Total subscriptions: $totalSubscriptions");
    printInfo("Users subscribed: $usersWithSubscriptions");
    echo "\n";
    printInfo("Next steps:", 0);
    printInfo("1. Run: php test-push-notification.php", 2);
    printInfo("2. Or open: test-push-notification.html in browser", 2);
} else {
    printWarning("No push subscriptions found in database");
    echo "\n";
    printInfo("To enable push notifications:", 0);
    printInfo("1. Ensure VAPID keys are configured", 2);
    printInfo("2. Open the app in a browser", 2);
    printInfo("3. Allow notification permission when prompted", 2);
    printInfo("4. Subscribe via profile/settings page", 2);
}

echo "\n";
