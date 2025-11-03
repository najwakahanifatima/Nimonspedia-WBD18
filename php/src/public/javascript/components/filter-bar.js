// Fungsi untuk fetch list produk saja (tanpa render langsung)
export function fetchProducts({
  categories = [],
  minPrice = null,
  maxPrice = null,
  page = 1,
  searchQuery = "",
  limitOverride = null
} = {}) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams();
    params.set('action', 'list');
    if (categories.length > 0) params.set('category', categories.join(','));
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (page > 1) params.set('page', page);
    if (searchQuery) params.set('search', searchQuery);
    params.set('limit', limitOverride !== null ? limitOverride : limit);

    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/app/controller/buyer/product.php?${params.toString()}`, true);
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.success) {
            totalPages = data.pagination.total_pages;
            resolve({
              products: data.data,
              pagination: data.pagination
            });
          } else {
            reject(new Error(data.message || 'Failed to fetch products'));
          }
        } catch (err) {
          console.error('Error parsing products:', err);
          resolve({ products: [], pagination: null });
        }
      } else {
        console.error('Request failed:', xhr.status);
        resolve({ products: [], pagination: null });
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error fetching products');
      resolve({ products: [], pagination: null });
    };
    
    xhr.send();
  });
}
import { loadProducts, createProductCard } from "./product-card.js";

let currentPage = 1;
let limit = 12; // jumlah produk per halaman (pagination)
let totalPages = null;
let currentCategories = [];
let currentMinPrice = null;
let currentMaxPrice = null;

export function fetchCategories() {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/buyer/product.php?action=categories', true);
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.success) {
            resolve(data.data || []);
          } else {
            reject(new Error(data.message || 'Failed to fetch categories'));
          }
        } catch (err) {
          console.error('Error parsing categories:', err);
          resolve([]);
        }
      } else {
        console.error('Request failed:', xhr.status);
        resolve([]);
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error fetching categories');
      resolve([]);
    };
    
    xhr.send();
  });
}

// Render Category and Filter bars
export function renderCategoryBar(containerId, categories) {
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

        refreshProducts([], currentMinPrice, currentMaxPrice);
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
      refreshProducts(currentCategories, currentMinPrice, currentMaxPrice);
      
    });
    list.appendChild(item);
  });

  // Price Filter
  const priceFilter = document.createElement("div");
  priceFilter.classList.add("price-filter");
  priceFilter.innerHTML = `
    <div>
      <label>Filter Harga:</label>
      <input type="number" id="min-price" placeholder="Min (Rp)" min="0">
      <span>-</span>
      <input type="number" id="max-price" placeholder="Max (Rp)" min="0">
      <button id="apply-price-filter">Terapkan</button>
    </div>
    <div class="filter-right">
      <label for="limit-select">Produk per Halaman:</label>
      <div class="custom-select-wrapper">
        <select id="limit-select">
          <option value="12">12</option>
          <option value="24">24</option>
          <option value="36">36</option>
          <option value="50">50</option>
        </select>
      </div>
    </div>


  `;


    container.appendChild(list);
    container.appendChild(priceFilter);

    // Handle price filter click
    document.getElementById("apply-price-filter").addEventListener("click", () => {
      const minPrice = parseFloat(document.getElementById("min-price").value) || null;
      const maxPrice = parseFloat(document.getElementById("max-price").value) || null;

      const url = new URL(window.location);
      if (minPrice !== null) {
        url.searchParams.set("min", minPrice);
        currentMinPrice = minPrice;
      } else {
        url.searchParams.delete("min");
        currentMinPrice = null;
      };

      if (maxPrice !== null) {
        url.searchParams.set("max", maxPrice);
        currentMaxPrice = maxPrice;
      } else {
        url.searchParams.delete("max");
        currentMaxPrice = null;
      }

      window.history.pushState({}, "", url);

      refreshProducts(currentCategories, minPrice, maxPrice);
    });

    // Handle dropdown limit
    const limitSelect = document.getElementById("limit-select");
    limitSelect.value = limit; // sinkron dengan nilai global
    limitSelect.addEventListener("change", (e) => {
      limit = parseInt(e.target.value);
      const url = new URL(window.location);
      url.searchParams.set("limit", limit);
      window.history.pushState({}, "", url);

      refreshProducts(currentCategories, currentMinPrice, currentMaxPrice, 1);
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

export async function refreshProducts(
  categories = [],
  minPrice = null,
  maxPrice = null,
  page = 1,
  searchQuery = ""
) {
  const container = document.getElementById("product-list");
  if (!container) return;

  try {
      // Build query parameters
      const params = new URLSearchParams();
      params.set('action', 'list');
      if (categories.length > 0) params.set('category', categories.join(','));
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (page > 1) params.set('page', page);
      if (searchQuery) params.set('search', searchQuery);
      params.set('limit', limit);

      const xhr = new XMLHttpRequest();
      xhr.open('GET', `/app/controller/buyer/product.php?${params.toString()}`, true);
      
      xhr.onload = function() {
        if (xhr.status === 200) {
          try {
            const data = JSON.parse(xhr.responseText);
            console.log('Response data:', data);

            if (!data.success) {
              container.innerHTML = "<p>Gagal memuat produk: " + (data.message || 'Unknown error') + "</p>";
              return;
            }

            const products = data.data;
            const pagination = data.pagination;

            if (!products) {
              console.warn('Products data is null or undefined');
              container.innerHTML = "<p>Tidak ada data produk.</p>";
              return;
            }

            currentPage = pagination.current_page;
            totalPages = pagination.total_pages;

            container.innerHTML = "";

            if (products.length === 0) {
              container.innerHTML = "<p>Produk tidak ditemukan.</p>";
              return;
            }

            products.forEach((p) => {
              const card = createProductCard(p);
              container.appendChild(card);
            });

            renderPagination();
            window.scrollTo({ top: 0, behavior: "smooth" });

          } catch (err) {
            console.error('Error parsing response:', err);
            container.innerHTML = "<p>Gagal memuat produk. Error: " + err.message + "</p>";
          }
        } else {
          console.error('HTTP Error:', xhr.status);
          container.innerHTML = "<p>Gagal memuat produk. HTTP Error: " + xhr.status + "</p>";
        }
      };
      
      xhr.onerror = function() {
        console.error('Network error loading products');
        container.innerHTML = "<p>Gagal memuat produk. Network error.</p>";
      };
      
      xhr.send();

  } catch (err) {
      console.error('Error loading products:', err);
      container.innerHTML = "<p>Gagal memuat produk. Error: " + err.message + "</p>";
  }
}

// Pagination
function renderPagination() {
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
      if (!disabled && page !== currentPage) {
        refreshProducts(currentCategories, currentMinPrice, currentMaxPrice, page);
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
      dots.classList.add('span-pagination');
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
      dots.classList.add('span-pagination');
      paginationBar.appendChild(dots);
    }
    createBtn(totalPages, totalPages);
  }

  createBtn("Next", currentPage + 1, currentPage === totalPages);
}

window.renderPagination = renderPagination;