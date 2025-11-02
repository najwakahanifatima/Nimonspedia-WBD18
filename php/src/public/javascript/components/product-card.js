/**
 * @param {Object} product - product data
 * @param {boolean} isAuthenticated
 */

// Load Product Card Template
export async function loadProductCardTemplate() {
  if (document.getElementById("product-card-template")) return;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', "/app/view/buyer/product-card.php", true);
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        const templateContainer = document.createElement("div");
        templateContainer.innerHTML = xhr.responseText.trim();
        document.body.appendChild(templateContainer.firstElementChild);
        resolve();
      } else {
        reject(new Error('Failed to load template'));
      }
    };
    
    xhr.onerror = function() {
      reject(new Error('Network error loading template'));
    };
    
    xhr.send();
  });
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
    let image_path = product.main_image_path;
    if (!image_path) image_path = 'image_placeholder.png';
    image_path = product.main_image_path && product.main_image_path.includes('/public/uploads/products/') 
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
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams();
    params.set('action', 'list');
    if (categoryId && categoryId !== '0') params.set('category', categoryId);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (page > 1) params.set('page', page);
    if (limit !== 24) params.set('limit', limit);
    if (searchQuery) params.set('search', searchQuery);

    const xhr = new XMLHttpRequest();
    xhr.open('GET', `/app/controller/buyer/product.php?${params.toString()}`, true);
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.success) {
            resolve({
              products: data.data,
              pagination: data.pagination
            });
          } else {
            reject(new Error(data.message || 'Failed to load products'));
          }
        } catch (error) {
          console.error('Error parsing products:', error);
          resolve({
            products: [],
            pagination: {
              current_page: 1,
              per_page: limit,
              total_items: 0,
              total_pages: 0
            }
          });
        }
      } else {
        console.error('HTTP Error:', xhr.status);
        resolve({
          products: [],
          pagination: {
            current_page: 1,
            per_page: limit,
            total_items: 0,
            total_pages: 0
          }
        });
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error loading products');
      resolve({
        products: [],
        pagination: {
          current_page: 1,
          per_page: limit,
          total_items: 0,
          total_pages: 0
        }
      });
    };
    
    xhr.send();
  });
}
