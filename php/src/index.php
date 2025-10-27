<?php
// DEBUG
error_log("INDEX.PHP LOADED: " . $_SERVER['REQUEST_URI']);

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

// DEBUG
error_log("Parsed URI: $uri");
error_log("Method: $method");

switch ($uri) {
        
    // Root redirect
    case '/':
        header('Location: /public/guest.php');
        exit;
        break;
        
    // API Controller routes
    case '/app/controller/register.php':
        require __DIR__ . '/app/controller/Register.php';
        break;
    case '/app/controller/login.php':
        require __DIR__ . '/app/controller/Login.php';
        break;
    case '/app/controller/logout.php':
        require __DIR__ . '/app/controller/Logout.php';
        break;
    case '/app/controller/checkAuth.php':
        require __DIR__ . '/app/controller/checkAuth.php';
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
    
    // Public view routes
    case '/public/guest.php':
        error_log("Loading guest.php");
        $file = __DIR__ . '/app/view/guest.php';
        if (file_exists($file)) {
            require $file;
        } else {
            error_log("Guest file not found: $file");
            echo "Guest file not found: $file";
        }
        break;
    case '/public/login.php':
        $file = __DIR__ . '/app/view/auth/login.php';
        if (file_exists($file)) {
            require $file;
        } else {
            echo "Login file not found: $file";
        }
        break;
    case '/public/register.php':
        $file = __DIR__ . '/app/view/auth/register.php';
        if (file_exists($file)) {
            require $file;
        } else {
            echo "Register file not found: $file";
        }
        break;
    case '/public/buyer.php':
        require __DIR__ . '/app/view/buyer/buyer.php';
        break;
    case '/public/seller.php':
        require __DIR__ . '/app/view/seller/seller.php';
        break;
    case '/public/profil.php':
        require __DIR__ . '/app/view/auth/profil.php';
        break;
   
    // Testing routes
    case '/test':
    case '/test/':
        require __DIR__ . '/app/view/test-api.php';
        break;
    case '/app/view/test-db.php':
        require __DIR__ . '/app/view/test-db.php';
        break;
    case '/app/view/reset-test.php':
        require __DIR__ . '/app/view/reset-test.php';
        break;
    case '/test-session':
        require __DIR__ . '/app/view/test-session.php';
        break;
    
    default:
        error_log("DEFAULT CASE HIT: $uri");
        $file = __DIR__ . $uri;
        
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