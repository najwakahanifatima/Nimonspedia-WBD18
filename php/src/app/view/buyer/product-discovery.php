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
    
    <link rel="preload" href="/public/css/global.css" as="style">
    <link rel="preload" href="/public/css/explore.css" as="style">
    
    <link rel="dns-prefetch" href="<?= $_SERVER['HTTP_HOST'] ?>">
    
    <link rel="stylesheet" href="/public/css/global.css">
    <link rel="stylesheet" href="/public/css/explore.css">
    
    <link rel="preload" href="/public/css/components/guest-skeleton.css" as="style" onload="this.onload=null;this.rel='stylesheet'">
    <link rel="preload" href="/public/css/components/filter-bar.css" as="style" onload="this.onload=null;this.rel='stylesheet'">
    <link rel="preload" href="/public/css/components/product-card.css" as="style" onload="this.onload=null;this.rel='stylesheet'">
    
    <noscript>
        <link rel="stylesheet" href="/public/css/components/guest-skeleton.css">
        <link rel="stylesheet" href="/public/css/components/filter-bar.css">
        <link rel="stylesheet" href="/public/css/components/product-card.css">
    </noscript>
    
    <link rel="icon" href="/public/img/favicon.svg">
    
    <!-- Preload module -->

    <link rel="modulepreload" href="/public/javascript/components/filter-bar.js">
    <link rel="modulepreload" href="/public/javascript/components/product-card.js">
</head>
<?php include __DIR__ . '/../layout/navbar.php'; ?>
<body>
    
    <!-- Image Header -->
    <section id="image-header">
        <img src="/public/img/explore1.svg" alt="Image Header">
        <img src="/public/img/explore2.svg" alt="Image Header">
    </section>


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
                autocomplete="off"
            >
            <!-- Lazy Load Image -->
            <img src="/public/img/search.svg" alt="Search" class="navbar-search-icon" loading="lazy">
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

    <!-- Optimizign JS nya -->
    <script type="module">
        document.body.style.opacity = '1';

        // Dynamic Import
        const loadApp = async () => {
            try {
                const [
                    { fetchCategories, renderCategoryBar, refreshProducts, fetchProducts },
                    { loadProductCardTemplate, createProductCard }
                ] = await Promise.all([
                    import("/public/javascript/components/filter-bar.js"),
                    import("/public/javascript/components/product-card.js")
                ]);

                const isAuthenticated = <?= $authenticated ? 'true' : 'false' ?>;

                function showSkeletonCards(count = 6) {
                    const template = document.getElementById("product-card-skeleton");
                    const container = document.getElementById("product-list");
                    container.innerHTML = "";
                    const fragment = document.createDocumentFragment();
                    for (let i = 0; i < count; i++) {
                        const clone = template.content.cloneNode(true);
                        fragment.appendChild(clone);
                    }
                    container.appendChild(fragment);
                }

                function hideSkeleton() {
                    document.getElementById("product-list").innerHTML = "";
                }

                // Load Template
                await loadProductCardTemplate();

                // Parallel Loading
                const [categories] = await Promise.all([
                    fetchCategories(),
                    new Promise(resolve => setTimeout(resolve, 0)) // yield untuk browser
                ]);

                categories.unshift({ category_id: 0, name: "Semua" });
                renderCategoryBar("category-filter", categories);

                const params = new URLSearchParams(window.location.search);
                const categoryId = params.get("category");

                showSkeletonCards();


                // State untuk pagination
                let currentPage = 1;
                let lastQuery = "";
                let lastCategories = categoryId ? categoryId.split(",").map(Number) : [];

                // Fungsi render produk dan pagination
                async function renderProductsPage({ page = 1, searchQuery = "", categories = lastCategories }) {
                    showSkeletonCards();
                    const { products, pagination } = await fetchProducts({
                        categories,
                        minPrice: null,
                        maxPrice: null,
                        page,
                        searchQuery
                    });
                    hideSkeleton();
                    // [FIX] Definisikan container di sini
                    const container = document.getElementById("product-list");
                    container.innerHTML = "";
                    products.forEach(p => {
                        const card = createProductCard(p, isAuthenticated);
                        container.appendChild(card);
                    });
                    // Gunakan renderPagination dari filter-bar.js
                    if (typeof window.renderPagination === "function") {
                        // Set state global agar pagination tetap sinkron
                        window.currentCategories = categories;
                        window.currentMinPrice = null;
                        window.currentMaxPrice = null;
                        window.currentPage = page;
                        window.totalPages = pagination ? pagination.total_pages : 1;
                        window.renderPagination(isAuthenticated);
                    }
                }

                // Initial render
                await renderProductsPage({ page: 1, searchQuery: "", categories: lastCategories });

                // Debounced Search dengan RequestIdleCallback
                const searchInput = document.getElementById("navbarSearchInput");
                let searchTimeout = null;

                searchInput.addEventListener("input", () => {
                    clearTimeout(searchTimeout);
                    searchTimeout = setTimeout(async () => {
                        const query = searchInput.value.trim();
                        const url = new URL(window.location);
                        if (query) url.searchParams.set("search", query);
                        else url.searchParams.delete("search");
                        window.history.pushState({}, "", url);

                        currentPage = 1;
                        lastQuery = query;
                        await renderProductsPage({ page: 1, searchQuery: query, categories: lastCategories });
                    }, 300);
                });

            } catch (error) {
                console.error('Failed to load app:', error);
                document.getElementById("product-list").innerHTML = '<p>Gagal memuat produk. Silakan refresh halaman.</p>';
            }
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', loadApp);
        } else {
            loadApp();
        }
    </script>
</body>
<?php include __DIR__ . '/../layout/footer.php'; ?>
</html>