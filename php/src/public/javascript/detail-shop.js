import { createProductCard, loadProductCardTemplate } from "./components/product-card.js";

window.addEventListener("DOMContentLoaded", () => {
  const isAuthenticated = window.isAuthFlag;
  const params = new URLSearchParams(window.location.search);
  const store_id = params.get("id");

  if (!store_id) {
    document.body.innerHTML = "<h2>Store not found</h2>";
    return;
  }

  console.log("Store ID:", store_id);

  function showSkeleton() {
    const skeleton = document.getElementById("shop-skeleton");
    const page = document.getElementById("shop-page");

    skeleton.classList.add("active");
    skeleton.classList.remove("hidden");

    page.classList.add("hidden");
    page.classList.remove("active");
  }

  function hideSkeleton() {
    const skeleton = document.getElementById("shop-skeleton");
    const page = document.getElementById("shop-page");

    skeleton.classList.add("hidden");
    skeleton.classList.remove("active");

    page.classList.add("active");
    page.classList.remove("hidden");
  }

  showSkeleton();

  const xhr = new XMLHttpRequest();
  xhr.open("GET", `/app/controller/buyer/store.php?action=get&id=${store_id}`, true);

  xhr.onload = function () {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        console.log("retrieved store:", data.info);
        console.log("retrieved products:", data.products);

        if (data.success && data.info) {
          const storeData = data.info;
          const productStoreData = data.products || [];

          renderStoreInfo(storeData);
          setupPagination(productStoreData);
          hideSkeleton();

        } else {
          document.body.innerHTML = "<h2>Store not found</h2>";
        }
      } catch (err) {
        console.error("Invalid JSON:", xhr.responseText);
        hideSkeleton();
      }
    } else {
      console.error("Request failed with status:", xhr.status);
      hideSkeleton();
    }
  };

  xhr.send();

  // Render store header/info
  function renderStoreInfo(store) {
    const store_logo_image = store.store_logo_path && store.store_logo_path.includes('/public/uploads/store_logo/') 
      ? store.store_logo_path
      : `/public/uploads/store_logo/${store.store_logo_path}`;

    const shopName = document.querySelector(".shop-name");
    const shopLocation = document.querySelector(".shop-location");
    const shopLogo = document.querySelector(".shop-logo");

    if (shopName) shopName.textContent = store.store_name || "Nama Toko";
    if (shopLocation) shopLocation.textContent = "Kota Bandung, Jawa Barat";
    if (shopLogo) shopLogo.src = store_logo_image;
  }

  // Render product cards
  async function renderProducts(products) {
    const productList = document.getElementById("product-list");
    if (!productList) return;

    productList.innerHTML = "";

    if (products.length === 0) {
      productList.innerHTML = "<p>Tidak ada produk di toko ini.</p>";
      return;
    }

    try {
      await loadProductCardTemplate();
      products.forEach(p => {
        const card = createProductCard(p, isAuthenticated);
        productList.appendChild(card);
      });
    } catch (err) {
      console.error(err);
    }
  }

  // Pagination
  let currentPage = 1;
  const itemsPerPage = 8;
  let totalPages = 1;
  let allProducts = [];

  function setupPagination(products) {
    console.log("setup paginagtion")
    allProducts = products;
    totalPages = Math.ceil(allProducts.length / itemsPerPage);
    renderPage(currentPage);
  }

  function renderPage(page) {
    currentPage = page;
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedProducts = allProducts.slice(start, end);
    renderProducts(paginatedProducts);
    renderPagination();
  }

  function renderPagination() {
    console.log("render paginagtion")

    const paginationBar = document.getElementById("pagination");
    if (!paginationBar) return;

    paginationBar.innerHTML = "";

    // if (totalPages <= 1) return;

    const createBtn = (label, page, disabled = false, active = false) => {
      const btn = document.createElement("button");
      btn.textContent = label;
      if (active) btn.classList.add("active");
      if (disabled) btn.disabled = true;
      btn.addEventListener("click", () => {
        if (!disabled && page !== currentPage) renderPage(page);
      });
      paginationBar.appendChild(btn);
    };

    // Prev
    createBtn("Prev", currentPage - 1, currentPage === 1);

    const maxVisible = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);

    if (start > 1) {
      createBtn("1", 1);
      if (start > 2) {
        const dots = document.createElement("span");
        dots.textContent = "…";
        dots.classList.add("dots");
        paginationBar.appendChild(dots);
      }
    }

    for (let i = start; i <= end; i++) {
      createBtn(i, i, false, i === currentPage);
    }

    if (end < totalPages) {
      if (end < totalPages - 1) {
        const dots = document.createElement("span");
        dots.textContent = "…";
        dots.classList.add("dots");
        paginationBar.appendChild(dots);
      }
      createBtn(totalPages, totalPages);
    }

    // Next
    createBtn("Next", currentPage + 1, currentPage === totalPages);

    console.log("DEBUG DONE PAGI")
  }

});
