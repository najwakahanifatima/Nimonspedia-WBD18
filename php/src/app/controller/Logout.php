<?php
session_start();
$_SESSION = [];
session_unset();
session_destroy();

foreach ($_COOKIE as $key => $value) {
    setcookie($key, '', time() - 3600, '/');
}

// Refresh ke halaman saat ini
header('Location: ' . $_SERVER['HTTP_REFERER']);
exit;
?>