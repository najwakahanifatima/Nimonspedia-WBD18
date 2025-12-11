<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$_SESSION = [];
session_unset();
session_destroy();

foreach ($_COOKIE as $key => $value) {
    setcookie($key, '', time() - 3600, '/');
}
header('Location: ' . $_SERVER['HTTP_REFERER']);
exit;
?>