<?php
$baseDir = __DIR__; // Selalu php/src/

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

switch ($uri) {
    case '/app/controller/register.php':
        require $baseDir . '/app/controller/Register.php';
        break;
    case '/app/controller/login.php':
        require $baseDir . '/app/controller/Login.php';
        break;
    case '/app/controller/checkAuth.php':
        require $baseDir . '/app/controller/checkAuth.php';
        break;
    case '/app/view/guest.php':
        require $baseDir . '/app/view/guest.php';
        break;
    case '/app/view/auth/login.php':
        require $baseDir . '/app/view/auth/login.php';
        break;
    case '/app/view/auth/register.php':
        require $baseDir . '/app/view/auth/register.php';
        break;
    case '/app/view/buyer/buyer.php':
        require $baseDir . '/app/view/buyer/buyer.php';
        break;
    case '/app/view/seller/seller.php':
        require $baseDir . '/app/view/seller/seller.php';
        break;
    case '/app/view/auth/profil.php':
        require $baseDir . '/app/view/auth/profil.php';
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
            http_response_code(404);
            echo '404 - Not Found';
        }
        break;
}
?>