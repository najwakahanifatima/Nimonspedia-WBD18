const cartListEl = document.getElementById("cart-list");
const grandTotalEl = document.getElementById("grand-total");
const checkoutBtn = document.getElementById("checkout-btn");
const badgeEl = document.getElementById("cart-badge-count");
const loadingOverlay = document.getElementById("loading-overlay");
const emptyTemplate = document.getElementById("empty-template").content;

const selectAllEl = document.getElementById("select-all");
const deleteSelectedBtn = document.getElementById("delete-selected");

let selectedItems = new Set();
let checkoutEnabled = true;
let currentUserId = null;

function getCurrentUser() {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/app/controller/checkAuth.php', true);
    xhr.withCredentials = true;
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        try {
          const response = JSON.parse(xhr.responseText);
          if (response.authenticated && response.user) {
            currentUserId = response.user.user_id;
            resolve(response.user);
          } else {
            resolve(null);
          }
        } catch (e) {
          console.error('Error parsing user data:', e);
          resolve(null);
        }
      } else {
        resolve(null);
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error getting user data');
      resolve(null);
    };
    
    xhr.send();
  });
}

async function checkCheckoutFeature() {
  try {
    const user = await getCurrentUser();
    
    if (!user || !user.user_id) {
      console.warn('User not authenticated, checkout disabled');
      checkoutEnabled = false;
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open("GET", `/api/node/admin/feature-access/user/${user.user_id}/feature/CHECKOUT`, true);

    return new Promise((resolve) => {
      xhr.onload = function() {
        if (xhr.status === 200) {
          try {
            const data = JSON.parse(xhr.responseText);
            checkoutEnabled = data.isEnabled !== false;
            console.log('Checkout feature status:', checkoutEnabled);
          } catch (err) {
            console.error('Error parsing feature check response:', err);
            checkoutEnabled = true;
          }
        } else {
          console.error('Failed to check checkout feature:', xhr.status);
          checkoutEnabled = true;
        }
        resolve();
      };

      xhr.onerror = function() {
        console.error('Network error checking checkout feature');
        checkoutEnabled = true;
        resolve();
      };

      xhr.send();
    });
  } catch (error) {
    console.error('Error in checkCheckoutFeature:', error);
    checkoutEnabled = true;
  }
}

export async function loadCart() {
  showLoading(true);
  
  await checkCheckoutFeature();
  
  const xhr = new XMLHttpRequest();
  xhr.open("GET", `/app/controller/buyer/cart.php?action=get`, true);

  xhr.onload = function () {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        console.log("retrieved data:", data);

        if (data && data.infos && Object.keys(data.infos).length > 0) {
          renderCart(data.infos);
        } else {
          renderEmpty();
        }
      } catch (err) {
        console.error("Invalid JSON:", xhr.responseText);
      }
    } else {
      console.error("Request failed with status:", xhr.status);
    }
    showLoading(false);
    console.log("done load xhr")
  };

  xhr.send();
}

function renderCart(cart) {
  cartListEl.innerHTML = "";
  let grandTotal = 0;
  let totalItems = 0;

  for (const store in cart) {
    const shop = document.createElement("div");
    shop.classList.add("cart-shop");

    const shopHeader = document.createElement("div");
    shopHeader.classList.add("shop-header");
    shopHeader.innerHTML = `
      <label for="shop-checkbox">
        <input type="checkbox" class="shop-checkbox" data-store="${store}"> 
        ${store}
      </label>
    `;
    shop.appendChild(shopHeader);

    let storeTotal = 0;

    cart[store]["items"].forEach((item) => {
      const subtotal = item.price * item.quantity;
      grandTotal += subtotal;
      storeTotal += subtotal;
      totalItems += item.quantity;

      const image_path = item.main_image_path && item.main_image_path.includes('/public/uploads/products/') 
      ? item.main_image_path 
      : `/public/uploads/products/${item.main_image_path}`;

      const row = document.createElement("div");
      row.classList.add("cart-item");
      row.innerHTML = `
       <input 
          type="checkbox" 
          class="item-checkbox" 
          id="item-${item.cart_item_id}" 
          data-id="${item.cart_item_id}"
          aria-label="Pilih produk ${item.product_name}"
        >
        <img src="${image_path}" alt="${item.product_name}">
        <div class="name">${item.product_name}</div>
        <div class="details-row">
            <div class="price">Rp${item.price.toLocaleString()}</div>
            <div class="qty-control">
            <button class="decrease">-</button>
            <span>${item.quantity}</span>
            <button class="increase">+</button>
            </div>
            <button class="delete-btn">🗑</button>
        </div>
      `;

    row.querySelector(".increase").onclick = () => {
        updateQty(item.cart_item_id, item.quantity + 1);
        console.log("detected incrase on cart_item_id: ", item.cart_item_id);
    };
    row.querySelector(".decrease").onclick = () => {
        if (item.quantity > 1) updateQty(item.cart_item_id, item.quantity - 1);
    };
    row.querySelector(".delete-btn").onclick = () => {
        removeItem(item.cart_item_id);
        console.log("removing cart_item_id ", item.cart_item_id)
    }

      const itemCheckbox = row.querySelector(".item-checkbox");
      itemCheckbox.addEventListener("change", (e) => {
        if (e.target.checked) selectedItems.add(item.cart_item_id);
        else selectedItems.delete(item.cart_item_id);
        updateSummarySelection();
      });

      shop.appendChild(row);
    });

    cartListEl.appendChild(shop);
  }

  grandTotalEl.textContent = "Rp" + grandTotal.toLocaleString();
  badgeEl.textContent = totalItems;

  setupCheckboxLogic();
  updateSummarySelection();
  updateCheckoutButton();
}

function setupCheckboxLogic() {
    document.querySelectorAll(".shop-checkbox").forEach((shopCb) => {
    shopCb.addEventListener("change", (e) => {
        const shopEl = e.target.closest(".cart-shop");
        const storeName = e.target.dataset.store;

        const items = shopEl.querySelectorAll("input.item-checkbox");

        items.forEach((cb) => {
        cb.checked = e.target.checked;
        const id = parseInt(cb.dataset.id);
        if (e.target.checked) {
            selectedItems.add(id);
        } else {
            selectedItems.delete(id);
        }
        });

        updateSummarySelection();
    });
    });

  selectAllEl.addEventListener("change", (e) => {
    const allItemCheckboxes = document.querySelectorAll(".item-checkbox");
    const allShopCheckboxes = document.querySelectorAll(".shop-checkbox");

    allItemCheckboxes.forEach((cb) => (cb.checked = e.target.checked));
    allShopCheckboxes.forEach((cb) => (cb.checked = e.target.checked));

    if (e.target.checked) {
      allItemCheckboxes.forEach((cb) =>
        selectedItems.add(parseInt(cb.dataset.id))
      );
    } else {
      selectedItems.clear();
    }

    updateSummarySelection();
  });

  deleteSelectedBtn.addEventListener("click", async () => {
    if (selectedItems.size === 0) return showCustomAlert('error', "Tidak ada item yang dipilih.");
  
    const res = await openConfirmDeleteItemFromCart();
    if (!res) return;
  
    showLoading(true);
    
    let completed = 0;
    const total = selectedItems.size;
    
    for (const id of selectedItems) {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/app/controller/buyer/cart.php?action=delete", true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      
      xhr.onload = function() {
        completed++;
        if (completed === total) {
          loadCart();
        }
      };
      
      xhr.onerror = function() {
        completed++;
        if (completed === total) {
          loadCart();
        }
      };
      
      xhr.send(JSON.stringify({ cart_id: id }));
    }
  });
}

function openConfirmDeleteItemFromCart() {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.id = 'address-modal';

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Hapus item yang dipilih dari keranjang?</h3>
            <div class="modal-actions">
                <div>
                    <button id="cancel-address" class="btn-change">Batal</button>
                    <button id="save-address" class="btn-change">Ya</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('cancel-address').addEventListener('click', () => {
      modal.remove();
      resolve(false);
    });
    document.getElementById('save-address').addEventListener('click', () => { 
      modal.remove();
      resolve(true); 
    })
  })
}

function updateSummarySelection() {
  const checkedItems = document.querySelectorAll(".item-checkbox:checked");
  const checkedCount = checkedItems.length;

  deleteSelectedBtn.disabled = checkedCount === 0;

  let grandTotal = 0;
  let totalQty = 0;

  document.querySelectorAll(".store-summary").forEach((s) => s.remove());

  document.querySelectorAll(".cart-shop").forEach((shop) => {
    const storeName = shop.querySelector(".shop-header label").textContent.trim();
    const storeItems = shop.querySelectorAll(".item-checkbox:checked");
    let storeSubtotal = 0;

    storeItems.forEach((cb) => {
      const row = cb.closest(".cart-item");
      const priceText = row
        .querySelector(".price")
        .textContent.replace(/[^\d]/g, "");
      const qty = parseInt(row.querySelector(".qty-control span").textContent);
      const subtotal = parseInt(priceText) * qty;
      storeSubtotal += subtotal;
      grandTotal += subtotal;
      totalQty += qty;
    });

    if (storeItems.length > 0) {
      const storeSummary = document.createElement("div");
      storeSummary.classList.add("store-summary");
      storeSummary.innerHTML = `
        <div class="summary-label">Subtotal ${storeName}</div>
        <div class="summary-value">Rp${storeSubtotal.toLocaleString()}</div>
      `;
      shop.appendChild(storeSummary);
    }
  });

  grandTotalEl.textContent = "Rp" + grandTotal.toLocaleString();
  badgeEl.textContent = totalQty;

  updateCheckoutButton(checkedCount, totalQty);
}

function updateCheckoutButton(checkedCount, totalQty) {
  if (checkedCount === undefined) {
    const checkedItems = document.querySelectorAll(".item-checkbox:checked");
    checkedCount = checkedItems.length;
    
    totalQty = 0;
    checkedItems.forEach((cb) => {
      const row = cb.closest(".cart-item");
      const qty = parseInt(row.querySelector(".qty-control span").textContent);
      totalQty += qty;
    });
  }

  const hasSelectedItems = checkedCount > 0;
  
  if (!checkoutEnabled) {
    checkoutBtn.disabled = true;
    checkoutBtn.textContent = 'Fitur Checkout Dinonaktifkan';
    checkoutBtn.style.cursor = 'not-allowed';
    checkoutBtn.style.opacity = '0.5';
  } else if (!hasSelectedItems) {
    checkoutBtn.disabled = true;
    checkoutBtn.textContent = 'Beli (0)';
    checkoutBtn.style.cursor = 'not-allowed';
    checkoutBtn.style.opacity = '0.5';
  } else {
    checkoutBtn.disabled = false;
    checkoutBtn.textContent = `Beli (${totalQty})`;
    checkoutBtn.style.cursor = 'pointer';
    checkoutBtn.style.opacity = '1';
  }
}

function renderEmpty() {
  cartListEl.innerHTML = "";
  const empty = emptyTemplate.cloneNode(true);
  empty.querySelector("#start-shopping").addEventListener("click", () => {
    window.location.href = "/explore";
  });
  cartListEl.appendChild(empty);
  grandTotalEl.textContent = "Rp0";
  checkoutBtn.disabled = true;
  badgeEl.textContent = "0";
  updateCheckoutButton();
}

async function updateQty(cart_id, newQty) {
  showLoading(true);
  
  const xhr = new XMLHttpRequest();
  xhr.open("POST", "/app/controller/buyer/cart.php?action=update", true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      console.log("updated cart id: ", cart_id, " to qty: ", newQty);
      loadCart();
    } else {
      console.error("Update qty failed:", xhr.status);
      showLoading(false);
    }
  };
  
  xhr.onerror = function() {
    console.error("Network error updating qty");
    showLoading(false);
  };
  
  xhr.send(JSON.stringify({ cart_id, quantity: newQty }));
}

async function removeItem(cart_id) {
  const res = await openConfirmDeleteItemFromCart();
  if (!res) return;
  
  showLoading(true);
  
  const xhr = new XMLHttpRequest();
  xhr.open("POST", "/app/controller/buyer/cart.php?action=delete", true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      console.log("remove cart id: ", cart_id);
      loadCart();
    } else {
      console.error("Remove item failed:", xhr.status);
      showLoading(false);
    }
  };
  
  xhr.onerror = function() {
    console.error("Network error removing item");
    showLoading(false);
  };
  
  xhr.send(JSON.stringify({ cart_id }));
}

function showLoading(state) {
  loadingOverlay.classList.toggle("hidden", !state);
}

checkoutBtn.addEventListener('click', () => {
  if (!checkoutEnabled) {
    showCustomAlert('error', 'Fitur checkout sedang dinonaktifkan oleh admin.');
    return;
  }

  const selectedItemsArray = [];

  document.querySelectorAll('.item-checkbox:checked').forEach(cb => {
    const itemRow = cb.closest('.cart-item');
    const quantity = parseInt(itemRow.querySelector('.qty-control span').textContent, 10);

    selectedItemsArray.push({
      cart_item_id: parseInt(cb.dataset.id),
      quantity: quantity
    });
  });

  if(selectedItemsArray.length === 0){
    showCustomAlert('error', 'Pilih minimal 1 item untuk checkout!');
    return;
  }

  sessionStorage.setItem('checkout_selected_items', JSON.stringify(selectedItemsArray));

  window.location.href = '/checkout';
});