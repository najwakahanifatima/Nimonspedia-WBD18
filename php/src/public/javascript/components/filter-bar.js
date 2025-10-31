import { loadProducts, createProductCard } from "./product-card.js";

let currentPage = 1;
const limit = 12; // jumlah produk per halaman
let totalPages = 1;
let currentCategories = [];
let currentMinPrice = null;
let currentMaxPrice = null;

// Fetch Categories
export function fetchCategories() {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/app/controller/buyer/category.php?action=list", true);

    xhr.onload = function () {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data.categories);
        } catch (err) {
          reject("Invalid JSON from server: " + xhr.responseText);
        }
      } else {
        reject("Request failed with status " + xhr.status);
      }
    };
    xhr.onerror = function () {
      reject("Network error while fetching categories");
    };

    xhr.send();
  });
}

// Render Caategory and Filter bars
export function renderCategoryBar(containerId, categories, isAuthenticated = false) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const list = document.createElement("div");
  list.classList.add("category-list");

  // Ambil kategori aktif dari URL
  const currentUrl = new URL(window.location.href);
  const activeParam = currentUrl.searchParams.get("category");
  currentCategories = activeParam ? activeParam.split(",").map(Number) : [];

  categories.forEach(cat => {
    const item = document.createElement("div");
    item.classList.add("category-item");
    item.textContent = cat.name;
    item.dataset.categoryId = cat.category_id;

    if (currentCategories.includes(Number(cat.category_id))) {
      item.classList.add("active");
    }

    item.addEventListener("click", () => {
      const catId = Number(cat.category_id);

      if (currentCategories.includes(null)) {
        currentCategories = [];
      }

      // Case Category "All"
      if (catId === 0) {
   
        currentCategories = [];
        document.querySelectorAll(".category-item").forEach(el => el.classList.remove("active"));
        item.classList.add("active"); // Mark "All" as active

        // Update URL: remove category param
        const url = new URL(window.location);
        url.searchParams.delete("category");
        window.history.pushState({}, "", url);

        refreshProducts([], isAuthenticated, currentMinPrice, currentMaxPrice);
        return;
      }

      // Toggle: aktif <-> nonaktif
      console.log("selected id exists?", currentCategories.includes(catId));
      console.log("Before:", item.classList.contains("active"));
      if (currentCategories.includes(catId)) {
        currentCategories = currentCategories.filter(id => id !== catId);
        item.classList.remove("active");
      } else {
        currentCategories.push(catId);
        item.classList.add("active");
      }

      console.log("After:", item.classList.contains("active"));
      console.log("Current categories:", currentCategories);
      
      // Deactivate "All" when selecting other categories
      const allBtn = document.querySelector('.category-item[data-category-id="0"]');
      if (allBtn) allBtn.classList.remove("active");

      // Update URL
      const url = new URL(window.location);
      console.log("cur cats: ", currentCategories);
      console.log("cur cat len: ", currentCategories.length);
      if (currentCategories.length > 0) {
        url.searchParams.set("category", currentCategories.join(","));
      } else {
        url.searchParams.delete("category");
        if (allBtn) allBtn.classList.add("active");
      }
      window.history.pushState({}, "", url);

      // Refresh produk
      updateActiveCategoriesUI();
      refreshProducts(currentCategories, isAuthenticated, currentMinPrice, currentMaxPrice);
      
    });
    list.appendChild(item);
});

// Price Filter
const priceFilter = document.createElement("div");
priceFilter.classList.add("price-filter");
priceFilter.innerHTML = `
  <label>Filter Harga:</label>
  <input type="number" id="min-price" placeholder="Min (Rp)" min="0">
  <span>-</span>
  <input type="number" id="max-price" placeholder="Max (Rp)" min="0">
  <button id="apply-price-filter">Terapkan</button>
`;

  container.appendChild(list);
  container.appendChild(priceFilter);

  // Handle price filter click
  document.getElementById("apply-price-filter").addEventListener("click", () => {
    const minPrice = parseFloat(document.getElementById("min-price").value) || null;
    const maxPrice = parseFloat(document.getElementById("max-price").value) || null;

    const url = new URL(window.location);
    if (minPrice !== null) url.searchParams.set("min", minPrice);
    else url.searchParams.delete("min");

    if (maxPrice !== null) url.searchParams.set("max", maxPrice);
    else url.searchParams.delete("max");

    window.history.pushState({}, "", url);

    refreshProducts(currentCategories, isAuthenticated, minPrice, maxPrice);
  });
}

function updateActiveCategoriesUI() {
  document.querySelectorAll(".category-item").forEach(el => {
    const id = Number(el.dataset.categoryId);
    if (id === 0 && currentCategories.length === 0) {
      el.classList.add("active");
    } else if (currentCategories.includes(id)) {
      el.classList.add("active");
    } else {
      el.classList.remove("active");
    }
  });
}

// Load and Render Products
export async function refreshProducts(
  categories = [],
  isAuthenticated = false,
  minPrice = null,
  maxPrice = null,
  page = 1,
  searchQuery = ""
) {
  const container = document.getElementById("product-list");
  const paginationBar = document.getElementById("pagination");

  if (paginationBar) paginationBar.innerHTML = "";

  currentCategories = (Array.isArray(categories)
    ? categories
    : categories
    ? [categories]
    : []
  ).filter((c) => c != null);

  currentMinPrice = minPrice;
  currentMaxPrice = maxPrice;
  currentPage = page;

  console.log("cur cats in refresh: ", currentCategories);

  const categoryQuery =
    currentCategories.length > 0 ? currentCategories.join(",") : null;

  console.log("cat query: ", categoryQuery);

  loadProducts(categoryQuery, minPrice, maxPrice, page, limit, searchQuery)
    .then((data) => {
      const products = data.products;
      totalPages = data.totalPages || 1;
      container.innerHTML = "";

      if (!products || products.length === 0) {
        container.innerHTML = "<p>Produk tidak ditemukan.</p>";
        return;
      }

      products.forEach((p) => {
        const card = createProductCard(p, isAuthenticated);
        container.appendChild(card);
      });

      renderPagination(isAuthenticated);
      window.scrollTo({ top: 0, behavior: "smooth" });
    })
    .catch((err) => {
      console.error(err);
      container.innerHTML = "<p>Gagal memuat produk.</p>";
    });
}


// Pagination
function renderPagination(isAuthenticated) {
  const paginationBar = document.getElementById("pagination");
  paginationBar.innerHTML = "";

  if (totalPages <= 1) return;

  const createBtn = (label, page, disabled = false, active = false) => {
    const btn = document.createElement("button");
    btn.textContent = label;
    if (active) btn.classList.add("active");
    if (disabled) btn.disabled = true;
    btn.addEventListener("click", () => {
      if (!disabled && page !== currentPage) {
        refreshProducts(currentCategories, isAuthenticated, currentMinPrice, currentMaxPrice, page);
      }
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
      dots.style.padding = "0 4px";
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
      dots.style.padding = "0 4px";
      paginationBar.appendChild(dots);
    }
    createBtn(totalPages, totalPages);
  }

  createBtn("Next", currentPage + 1, currentPage === totalPages);
}
