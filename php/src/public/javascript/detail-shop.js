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
    document.getElementById("shop-skeleton").style.display = "block";
    document.getElementById("shop-page").style.display = "none";
  }

  function hideSkeleton() {
    document.getElementById("shop-skeleton").style.display = "none";
    document.getElementById("shop-page").style.display = "block";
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
          renderProducts(productStoreData);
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
    const shopLogo = document.querySelector(".shop-logo")

    if (shopName) shopName.textContent = store.store_name || "Nama Toko";
    if (shopLocation) shopLocation.textContent = "Kota Bandung, Jawa Barat"
    if (shopLogo) shopLogo.src = store_logo_image;
  }

  // Render product cards
  async function renderProducts(products) {
    const productList = document.getElementById("product-list");
    if (!productList) return;

    productList.innerHTML = "";
    
    console.log("in render product: ", products);
    console.log(products.length);

    if (products.length == 0) {
        productList.innerHTML = "<p>Tidak ada produk di toko ini.</p>";
        return;
    }

    console.log("DEBUG POINT 1")
    try {
        await loadProductCardTemplate();
        products.forEach(p => {
            const card = createProductCard(p, isAuthenticated);
            productList.appendChild(card);
        });
    } catch (err) {
        console.error(err);
    }

    console.log("DEBUG POINT 2")
  }

  // Tab Navigation -> ga dipake untuk saat ini
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", (e) => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      e.target.classList.add("active");
    });
  });
});
