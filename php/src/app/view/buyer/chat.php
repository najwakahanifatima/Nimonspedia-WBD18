<?php
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

$user = AuthMiddleware::getUser();
$authenticated = AuthMiddleware::isAuthenticated();

// // Read React build assets from index.html
// $reactIndexPath = __DIR__ . '/../../../../react/dist/index.html';
// $reactAssets = ['js' => [], 'css' => []];

// if (file_exists($reactIndexPath)) {
//     $html = file_get_contents($reactIndexPath);

//     // Extract JS files
//     preg_match_all('/src="(\/assets\/[^"]+\.js)"/', $html, $jsMatches);
//     if (!empty($jsMatches[1])) {
//         $reactAssets['js'] = $jsMatches[1];
//     }

//     // Extract CSS files
//     preg_match_all('/href="(\/assets\/[^"]+\.css)"/', $html, $cssMatches);
//     if (!empty($cssMatches[1])) {
//         $reactAssets['css'] = $cssMatches[1];
//     }
// }
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chat - Nimonspedia</title>

    <!-- Navbar styles -->
    <link rel="stylesheet" href="/public/css/global.css">
    <link rel="stylesheet" href="/public/css/navbar.css">
    <link rel="stylesheet" href="/public/css/alert.css">

    <!-- React app CSS -->
    <?php foreach ($reactAssets['css'] as $css): ?>
    <link rel="stylesheet" crossorigin href="<?= htmlspecialchars($css) ?>">
    <?php endforeach; ?>

    <!-- Navbar scripts -->
    <script>
        console.log('Before loading scripts');
    </script>
    <script src="/public/javascript/alert.js" onerror="console.error('Failed to load alert.js')"></script>
    <script src="/public/javascript/checkAuth.js" onerror="console.error('Failed to load checkAuth.js')"></script>
    <script src="/public/javascript/navbar.js" onerror="console.error('Failed to load navbar.js')"></script>
    <script>
        // Verify navbar.js loaded
        console.log('After loading navbar.js');
        console.log('window.updateChatBadge available:', !!window.updateChatBadge);
        console.log('window.updateChatBadge:', window.updateChatBadge);

        // If not available, define a fallback and log
        if (!window.updateChatBadge) {
            console.error('CRITICAL: window.updateChatBadge not defined by navbar.js!');
        }
    </script>

    <!-- React app JS -->
    <?php if (!empty($reactAssets['js'])): ?>
    <script type="module" crossorigin src="<?= htmlspecialchars($reactAssets['js'][0]) ?>"></script>
    <?php for ($i = 1; $i < count($reactAssets['js']); $i++): ?>
    <link rel="modulepreload" crossorigin href="<?= htmlspecialchars($reactAssets['js'][$i]) ?>">
    <?php endfor; ?>
    <?php endif; ?>
</head>
<body>
    <!-- Navbar HTML -->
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

    <!-- React app root -->
    <div id="root"></div>
</body>
</html>
