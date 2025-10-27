<?php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

switch ($uri) {
    case '/app/controller/register.php':
        require __DIR__ . '/app/controller/Register.php';
        break;
    case '/app/controller/login.php':
        require __DIR__ . '/app/controller/Login.php';
        break;
    case '/app/controller/checkAuth.php':
        require __DIR__ . '/app/controller/checkAuth.php';
        break;
    
    // Add routing for PHP view files
    case '/public/guest.php':
        require __DIR__ . '/app/view/guest.php';
        break;
    case '/public/login.php':
        require __DIR__ . '/app/view/auth/login.php';
        break;
    case '/public/register.php':
        require __DIR__ . '/app/view/auth/register.php';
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
    
    default:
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
            http_response_code(404);
            echo '404 - Not Found';
        }
        break;
}
?>