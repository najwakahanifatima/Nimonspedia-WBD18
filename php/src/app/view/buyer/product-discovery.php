<?php
require_once __DIR__ . '/../../middleware/AuthMiddleware.php';

$user = AuthMiddleware::getUser();
$authenticated = AuthMiddleware::isAuthenticated();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nimonspedia</title>
    <link rel="stylesheet" href="/public/css/global.css">
    <link rel="stylesheet" href="/public/css/explore.css">
    <link rel="stylesheet" href="/public/css/components/guest-skeleton.css">
    <link rel="stylesheet" href="/public/css/components/filter-bar.css">
    <link rel="stylesheet" href="/public/css/components/product-card.css">
    <link rel="icon" href="/public/img/favicon.svg">
</head>

<body>
    <?php include __DIR__ . '/../layout/navbar.php'; ?>
    
    <!-- Product Skeleton Template -->
    <template id="product-card-skeleton">
        <div class="product-card skeleton">
            <div class="skeleton-img"></div>
            <div class="skeleton-text w-80"></div>
            <div class="skeleton-text w-60"></div>
            <div class="skeleton-text w-40"></div>
        </div>
    </template>

    <div class="product-page">
        <!-- Navbar Search -->
        <section class="navbar-search">
                <input 
                    type="text" 
                    id="navbarSearchInput" 
                    placeholder="Cari produk..." 
                    class="navbar-search-input"
                >
                <img src="/public/img/search.svg" alt="Search" class="navbar-search-icon">
        </section>
        <!-- Category Filter -->
        <section id="category-filter" class="category-bar">
            <h2 class="category-title">Kategori Pilihan</h2>
        </section>

        <!-- Product Section -->
        <section id="product-list" class="product-grid"></section>

        <!-- Pagination -->
        <div id="pagination" class="pagination-bar"></div>
    </div>

    <!-- JS -->
    <script type="module">
        import { fetchCategories, renderCategoryBar, refreshProducts } from "/public/javascript/components/filter-bar.js";
        import { loadProductCardTemplate } from "/public/javascript/components/product-card.js";

        const isAuthenticated = <?= $authenticated ? 'true' : 'false' ?>;

        function showSkeletonCards(count = 6) {
            const template = document.getElementById("product-card-skeleton");
            const container = document.getElementById("product-list");
            container.innerHTML = "";
            for (let i = 0; i < count; i++) {
                const clone = template.content.cloneNode(true);
                container.appendChild(clone);
            }
        }

        function hideSkeleton() {
            document.getElementById("product-list").innerHTML = "";
        }

        document.body.style.opacity = '0';

        (async () => {
            await loadProductCardTemplate();

            // Load Categories
            const categories = await fetchCategories();
            categories.unshift({ category_id: 0, name: "All" });
            renderCategoryBar("category-filter", categories, isAuthenticated);

            const params = new URLSearchParams(window.location.search);
            const categoryId = params.get("category");

            showSkeletonCards();
            try {
                await refreshProducts(categoryId, isAuthenticated);
            } finally {
                hideSkeleton();

                const searchInput = document.getElementById("navbarSearchInput");

                // Debounce
                let searchTimeout = null;
                searchInput.addEventListener("input", () => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    const query = searchInput.value.trim();
                    const url = new URL(window.location);
                    if (query) url.searchParams.set("search", query);
                    else url.searchParams.delete("search");
                    window.history.pushState({}, "", url);

                    refreshProducts([], isAuthenticated, null, null, 1, query);
                }, 400);
                });


            }

            document.body.style.opacity = '1';
        })();
    </script>
</body>
</html>
