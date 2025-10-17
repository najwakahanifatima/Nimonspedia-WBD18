<?php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

switch ($uri) {
    case '/app/controller/register.php':
        require __DIR__ . '/src/app/controller/register.php';
        break;
    case '/app/controller/login.php':
        require __DIR__ . '/src/app/controller/login.php';
        break;
    case '/app/controller/checkAuth.php':
        require __DIR__ . '/src/app/controller/checkAuth.php';
        break;
    case '/app/controller/getSession.php':
        require __DIR__ . '/src/app/controller/getSession.php';
        break;
    
    default:
        $file = __DIR__ . '/src' . $uri;
        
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