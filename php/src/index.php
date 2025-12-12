<?php
$baseDir = __DIR__; // Selalu php/src/

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Debug logging
error_log("===== INDEX.PHP =====");
error_log("URI: $uri");
error_log("Method: $method");
error_log("Session ID: " . session_id());
error_log("User ID: " . ($_SESSION['user_id'] ?? 'not set'));
error_log("====================");


if ($method === 'GET' && preg_match('#^/api/payment/status/(.+)$#', $uri, $matches)) {
    error_log("Matched: Payment Status - " . $matches[1]);
    require $baseDir . '/app/controller/payment/PaymentController.php';
    exit;
}


switch ($uri) {
        
    // Root redirect
    case '/':
        header('Location: /explore');
        exit;
        break;
        
    // API Controller routes
    case '/hash':
        require __DIR__ . '/app/model/hash.php';
        break;

    case '/app/controller/register.php':
        require $baseDir . '/app/controller/Register.php';
        break;
    case '/app/controller/login.php':
        require $baseDir . '/app/controller/Login.php';
        break;
    case '/app/controller/logout.php':
        require __DIR__ . '/app/controller/Logout.php';
        break;
    case '/app/controller/logout.php':
        require __DIR__ . '/app/controller/Logout.php';
        break;
    case '/app/controller/checkAuth.php':
        require $baseDir . '/app/controller/checkAuth.php';
        break;
    
    case '/app/controller/buyer/product.php':
        require __DIR__ . '/app/controller/buyer/Product.php';
        break;

    // Buyer API routes
    case '/api/buyer/stores':
        require __DIR__ . '/app/controller/buyer/Stores.php';
        break;

    case '/api/seller/export/csv':
        $_SERVER['PATH_INFO'] = '/csv';
        require __DIR__ . '/app/controller/seller/ExportController.php';
        break;
    case '/api/seller/export/excel':
        $_SERVER['PATH_INFO'] = '/excel';
        require __DIR__ . '/app/controller/seller/ExportController.php';
        break;
    
    // Seller API routes
    case '/api/seller/store':
        require __DIR__ . '/app/controller/seller/StoreController.php';
        break;
    case (preg_match('/^\/api\/seller\/products/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/seller/products', '', $uri);
        require __DIR__ . '/app/controller/seller/ProductController.php';
        break;
    case (preg_match('/^\/api\/seller\/orders/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/seller/orders', '', $uri);
        require __DIR__ . '/app/controller/seller/OrderController.php';
        break;

    // Chat API routes
    case (preg_match('/^\/api\/chat/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/chat', '', $uri);
        require __DIR__ . '/app/controller/ChatController.php';
        break;

    // Feature Flag API routes
    case (preg_match('/^\/api\/user\/feature/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/user/feature', '', $uri);
        require __DIR__ . '/app/controller/FeatureFlagController.php';
        break;
    case '/api/user/features':
        require __DIR__ . '/app/controller/FeatureFlagController.php';
        break;

    // Push Notification API routes
    case (preg_match('/^\/api\/push/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/push', '', $uri);
        require __DIR__ . '/app/controller/PushNotificationController.php';
        break;
    case (preg_match('/^\/api\/seller\/auctions/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/seller/auctions', '', $uri);
        require __DIR__ . '/app/controller/seller/SellerAuctionController.php';
        break;
    case (preg_match('/^\/api\/buyer\/auctions/', $uri) ? true : false):
        $_SERVER['PATH_INFO'] = str_replace('/api/buyer/auctions', '', $uri);
        require __DIR__ . '/app/controller/buyer/BuyerAuctionController.php';
        break;
    
    // Seller view routes
    case '/seller/dashboard':
        require __DIR__ . '/app/view/seller/dashboard.php';
        break;
    case '/seller/products':
        require __DIR__ . '/app/view/seller/products.php';
        break;
    case '/seller/products/add':
        require __DIR__ . '/app/view/seller/add-product.php';
        break;
    case '/seller/products/edit':
        require __DIR__ . '/app/view/seller/edit-product.php';
        break;
    case '/seller/orders':
        require __DIR__ . '/app/view/seller/orders.php';
        break;
    case '/seller/store':
        require __DIR__ . '/app/view/seller/store.php';
        break;
    
    // Buyer view routes
    case '/explore':
        error_log("Loading Explore Page");
        $file = __DIR__ . '/app/view/buyer/product-discovery.php';
        if (file_exists($file)) {
            require $file;
        } else {
            error_log("Guest file not found: $file");
            echo "Guest file not found: $file";
        }
        break;
    case (preg_match('/^\/auctions(\/\d+)?$/', $uri) ? true : false):
        // Serve React app for auction pages
        $reactIndexPath = __DIR__ . '/../react/dist/index.html';
        if (file_exists($reactIndexPath)) {
            require $reactIndexPath;
        } else {
            http_response_code(404);
            echo "React build not found. Run: cd react && npm run build";
        }
        break;
    
    case '/product':
        require $baseDir . '/app/view/buyer/detail-product.php';
        break;
    case '/cart':
        require $baseDir . '/app/view/buyer/cart.php';
        break;
    case '/order-history':
        require $baseDir . '/app/view/buyer/order-history.php';
        break;
    case '/checkout':
        require $baseDir . '/app/view/buyer/checkout.php';
        break;
    case '/shop':
        require $baseDir . '/app/view/buyer/detail-shop.php';
        break;
    case '/chat':
        require $baseDir . '/app/view/buyer/chat.php';
        break;
    case '/login':
        require $baseDir . '/app/view/auth/login.php';
        break;
    case '/register':
        require $baseDir . '/app/view/auth/register.php';
        break;
    case '/profile':
        require $baseDir . '/app/view/auth/profil.php';
        break;
    case '/edit-profile':
        require $baseDir . '/app/view/auth/editProfil.php';
        break;
    case '/change-password':
        require $baseDir . '/app/view/auth/changePassword.php';
        break;
    case '/register-toko':
        require $baseDir . '/app/view/auth/register-toko.php';
        break;
    case '/api/reviews/create':
        require __DIR__ . '/app/controller/ReviewController.php';
        (new ReviewController())->create();
        break;
    case '/api/reviews/list':
        require __DIR__ . '/app/controller/ReviewController.php';
        $productId = $_GET['product_id'] ?? 0;
        (new ReviewController())->getReviews($productId);
        break;
    case '/api/reviews/reply':
        require __DIR__ . '/app/controller/ReviewController.php';
        (new ReviewController())->replySeller();
        break;

    // React service worker
    case '/service-worker.js':
        $file = __DIR__ . '/../react/dist/service-worker.js';
        if (file_exists($file)) {
            header('Content-Type: application/javascript');
            header('Service-Worker-Allowed: /');
            readfile($file);
        } else {
            http_response_code(404);
            echo "Service worker not found";
        }
        break;

    // React app assets
    case (preg_match('/^\/assets\//', $uri) ? true : false):
        $file = __DIR__ . '/../react/dist' . $uri;
        if (file_exists($file) && is_file($file)) {
            $ext = pathinfo($file, PATHINFO_EXTENSION);
            $types = [
                'js' => 'application/javascript',
                'css' => 'text/css',
                'json' => 'application/json',
                'png' => 'image/png',
                'jpg' => 'image/jpeg',
                'jpeg' => 'image/jpeg',
                'gif' => 'image/gif',
                'svg' => 'image/svg+xml',
                'ico' => 'image/x-icon',
            ];
            if (isset($types[$ext])) {
                header('Content-Type: ' . $types[$ext]);
            }
            readfile($file);
        } else {
            http_response_code(404);
            echo "Asset not found: $uri";
        }
        break;

    default:
        $file = $baseDir . $uri;
        if (file_exists($file) && is_file($file)) {
            $ext = pathinfo($file, PATHINFO_EXTENSION);
            $types = [
                'html' => 'text/html',
                'css' => 'text/css',
                'js' => 'application/javascript',
                'json' => 'application/json',
                'png' => 'image/png',
                'jpg' => 'image/jpeg',
                'jpeg' => 'image/jpeg',
                'gif' => 'image/gif',
                'svg' => 'image/svg+xml',
                'ico' => 'image/x-icon',
            ];
            if (isset($types[$ext])) {
                header('Content-Type: ' . $types[$ext]);
            }
            readfile($file);
        } else {
            // 404 Page
            http_response_code(404);
            ?>
            <!DOCTYPE html>
            <html>
            <head>
                <title>404 - Page Not Found</title>
                <style>
                    body { font-family: Arial, sans-serif; text-align: center; padding: 2rem; background: #f5f5f5; }
                    .container { max-width: 600px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; }
                    h1 { color: #e74c3c; }
                    a { color: #3498db; text-decoration: none; }
                    .debug { background: #f8f9fa; padding: 1rem; border-radius: 4px; margin: 1rem 0; text-align: left; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>404 - Page Not Found</h1>
                    <p>The page you are looking for does not exist.</p>
                    <div class="debug">
                        <strong>Debug Info:</strong><br>
                        Requested URI: <?= htmlspecialchars($uri) ?><br>
                        Method: <?= htmlspecialchars($method) ?><br>
                        File Path: <?= htmlspecialchars(__DIR__ . $uri) ?><br>
                        File Exists: <?= file_exists(__DIR__ . $uri) ? 'Yes' : 'No' ?><br>
                        Current Dir: <?= __DIR__ ?><br>
                        Real Path: <?= realpath(__DIR__) ?>
                    </div>
                    <p>
                        <a href="/test-routing">Test Routing</a> | 
                        <a href="/test-session">Test Session</a>
                    </p>
                </div>
            </body>
            </html>
            <?php
        }
        break;
}
?>