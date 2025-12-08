<?php
$midtransConfig = require __DIR__ . '/../../midtrans.php';
?>

<link rel="stylesheet" href="/public/css/global.css">
<link rel="stylesheet" href="/public/css/navbar.css">
<link rel="stylesheet" href="/public/css/alert.css">

<nav class="navbar">
    <div class="navbar-left">
        <a href="#" class="navbar-logo" id="navbarLogo">
            <img src="/public/img/nimonspedia.png" alt="Nimonspedia" height="32">
        </a>
    </div>
    <div class="navbar-center" id="navbar-center">
        <!-- Dynamic content -->
    </div>
</nav>

<div class="navbar-mobile-header">
    <a href="#" class="navbar-logo-mobile" id="navbarLogoMobile">
        <img src="/public/img/nimonspedia.png" alt="Nimonspedia" height="32">
    </a>
    <button class="navbar-hamburger" id="navbarHamburgerBtn">
        <img src="/public/img/hamburger.svg" alt="Menu" height="32">
    </button>
</div>
<div class="navbar-mobile-menu" id="navbarMobileMenu">
    <!-- Dynamic content -->
</div>

<div class="topup-popup-overlay" id="topupPopupOverlay"></div>

<script src="/public/javascript/alert.js" defer></script>
<script src="/public/javascript/checkAuth.js"></script>
<script src="/public/javascript/navbar.js" defer></script>
<script src="<?= $midtransConfig['snap_url'] ?>" 
        data-client-key="<?= $midtransConfig['client_key'] ?>">
</script>