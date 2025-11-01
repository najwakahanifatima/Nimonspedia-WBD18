/**
 * @param {Object} product - product data
 * @param {boolean} isAuthenticated
 */

// Load Product Card Template
export async function loadProductCardTemplate() {
  if (document.getElementById("product-card-template")) return;

  const response = await fetch("/app/view/buyer/product-card.php");
  const html = await response.text();

  const templateContainer = document.createElement("div");
  templateContainer.innerHTML = html.trim();

  document.body.appendChild(templateContainer.firstElementChild);
}

// Create Product Card
export function createProductCard(product, isAuthenticated = false) {

    const template = document.getElementById("product-card-template");
    const card = template.content.cloneNode(true);

    const link = card.querySelector(".product-card-link");
    const img = card.querySelector(".product-image");
    const title = card.querySelector(".product-title");
    const cat = card.querySelector(".product-category");
    const shop = card.querySelector(".product-shop");
    const price = card.querySelector(".product-price");
    const image_path = product.main_image_path && product.main_image_path.includes('/public/uploads/products/') 
    ? product.main_image_path 
    : `/public/uploads/products/${product.main_image_path}`;

    link.href = `/product?id=${product.product_id}`;
    img.src = image_path;
    img.alt = product.product_name;
    title.textContent = product.product_name;
    cat.textContent = product.category_name;
    price.textContent = `${"Rp"}${parseFloat(product.price).toLocaleString()}`;
    shop.textContent = product.store_name;

    console.log("product ", product.product_name, " stock is ", product.stock);

    if (product.stock <= 0) {
      const wrapper = card.querySelector(".product-media");
      wrapper.classList.add('out-of-stock');
      const emptytext = card.querySelector('.overlay-text');
      emptytext.textContent = 'Stok Habis';
      console.log('product stock is 0')
    } else {
      img.classList.remove('.out-of-stock');
    }

    return card;
}

// Load Products (Pagination)
export async function loadProducts(categoryId = null, minPrice = null, maxPrice = null, page = 1, limit = 24, searchQuery = "") {
  try {
      const params = new URLSearchParams();
      params.set('action', 'list');
      if (categoryId && categoryId !== '0') params.set('category', categoryId);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (page > 1) params.set('page', page);
      if (limit !== 24) params.set('limit', limit);
      if (searchQuery) params.set('search', searchQuery);

      // ✅ GUNAKAN ENDPOINT BUYER YANG SUDAH DIPERBAIKI
      const response = await fetch(`/app/controller/buyer/product.php?${params.toString()}`);
      const data = await response.json();

      if (!data.success) {
          throw new Error(data.message || 'Failed to load products');
      }

      return {
          products: data.data,
          pagination: data.pagination
      };
  } catch (error) {
      console.error('Error loading products:', error);
      return {
          products: [],
          pagination: {
              current_page: 1,
              per_page: limit,
              total_items: 0,
              total_pages: 0
          }
      };
  }
}
