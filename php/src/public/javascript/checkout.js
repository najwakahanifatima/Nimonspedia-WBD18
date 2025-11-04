let cartItems = [];
let userData = [];

document.addEventListener('DOMContentLoaded', () => {
  const selectedItems = JSON.parse(sessionStorage.getItem('checkout_selected_items') || '[]');

  if(selectedItems.length === 0){
    showCustomAlert('error', 'Tidak ada item yang dipilih.');
    window.location.href = '/cart';
    return;
  }

  console.log("selected items: ", selectedItems)

  // Fetch detail produk
  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/app/controller/buyer/Get_checkout_items.php', true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      try {
        const data = JSON.parse(xhr.responseText);
        console.log("data: ", data);
        console.log("cartItems: ", data.infos);
        cartItems = data.infos;
        userData = data.userData;
        console.log("user data: ", userData);

        if(cartItems.length === 0){
          showCustomAlert('error', 'Item tidak tersedia.');
          window.location.href = '/cart';
          return;
        }
        renderCheckout(cartItems);
      } catch (err) {
        console.error('Error parsing response:', err);
        showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
      }
    } else {
      console.error('Request failed:', xhr.status);
      showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
    }
  };
  
  xhr.onerror = function() {
    console.error('Network error');
    showCustomAlert('error', 'Terjadi kesalahan saat memuat data checkout.');
  };
  
  xhr.send(JSON.stringify({ items: selectedItems }));
});

// Format nominal uang/harga
function formatIDR(number) {
  return 'Rp' + Number(number).toLocaleString('id-ID');
}

// Komponen Modular
function AddressCard({ title, address }) {
  const div = document.createElement('div');
  div.className = 'card';
  div.innerHTML = `
    <div class="card-header">ALAMAT PENGIRIMAN</div>
    <div class="address-section">
      <div class="address-icon">📍</div>
      <div class="address-content">
        <div class="address-title"><span>${title}</span></div>
        <div class="address-text">${address}</div>
      </div>
      <button class="btn-change">Ganti</button>
    </div>
  `;
  return div;
}

function ProductItem({ image, name, desc, price, qty }) {
  const div = document.createElement('div');
  div.className = 'product-item';
  div.innerHTML = `
    <img src="${image}" alt="Product" class="product-image">
    <div class="product-info">
      <div class="product-name">${name}</div>
      <div class="product-variant">${desc}</div>
      <div class="product-price-qty">
        <div class="product-quantity">${qty} x ${formatIDR(price)}</div>
      </div>
    </div>
  `;
  return div;
}

function OrderCard({ storeName, products, protection, shipping, notes }) {
  const div = document.createElement('div');
  div.className = 'card order-card';
  div.innerHTML = `
    <div class="card-header">PESANAN</div>
    <div class="store-header">
      <div class="store-icon">${storeName[0]}</div>
      <div class="store-name">${storeName}</div>
    </div>
  `;
  products.forEach(p => div.appendChild(ProductItem(p)));

  // Pilihan Proteksi Pengiriman
  const protectionDiv = document.createElement('div');
  protectionDiv.className = 'protection-option';
  protectionDiv.innerHTML = `
    <input type="checkbox" class="protection-checkbox" aria-label="">
    <div class="protection-info">
      <label class="protection-label">
        <span class="protection-icon">🛡️</span>
        <span>${protection.text}</span>
      </label>
      <div class="protection-price">${protection.price}</div>
    </div>
  `;
  div.appendChild(protectionDiv);

  // Shipping
  const shippingDiv = document.createElement('div');
  shippingDiv.className = 'shipping-selector';
  shippingDiv.innerHTML = `
    <div class="shipping-header">
      <span class="shipping-type">${shipping.type} (${shipping.price})</span>
      <span class="chevron-icon">▼</span>
    </div>
    <div class="shipping-estimate">${shipping.estimate}</div>
    <div class="shipping-insurance">
      <input type="checkbox" class="insurance-checkbox" aria-label="">
      <label class="insurance-label">${shipping.insurance}</label>
    </div>
  `;
  div.appendChild(shippingDiv);

  // Notes
  const notesDiv = document.createElement('div');
  notesDiv.className = 'notes-section';
  notesDiv.innerHTML = `
    <span class="notes-icon">📝</span>
    <input type="text" class="notes-input" placeholder="Kasih Catatan" maxlength="200" value="${notes}">
    <span class="notes-counter">${notes.length}/200</span>
  `;
  div.appendChild(notesDiv);

  return div;
}

// Summary Checkout
function SummaryCard({ totals, balance }) {
    const div = document.createElement('div');
    div.className = 'summary-card';
    div.innerHTML = `<h3 class="summary-title">Cek ringkasan transaksimu, yuk</h3>`;

    // Balance info
    const balanceDiv = document.createElement('div');
    balanceDiv.className = 'balance-info';
    balanceDiv.innerHTML = `
        <span class="balance-label">Saldo Saat Ini</span>
        <span class="balance-value">${formatIDR(balance)}</span>
    `;
    div.appendChild(balanceDiv);

    // Summary rows
    const rows = [
        { label: 'Total Harga Barang', value: formatIDR(totals.totalPrice || 0) },
        { label: 'Total Ongkos Kirim', value: formatIDR(totals.shippingCost || 0) },
        { label: 'Total Proteksi', value: formatIDR(totals.protectionCost || 0) }
    ];
    rows.forEach(item => {
        const row = document.createElement('div');
        row.className = 'summary-row';
        row.innerHTML = `<span class="summary-label">${item.label}</span><span class="summary-value">${item.value}</span>`;
        div.appendChild(row);
    });

    const totalDiv = document.createElement('div');
    totalDiv.className = 'summary-total';
    totalDiv.innerHTML = `<span>Total Tagihan</span><span>${formatIDR(totals.grandTotal || 0)}</span>`;
    div.appendChild(totalDiv);

    const btn = document.createElement('button');
    btn.className = 'btn-checkout';
    btn.innerHTML = `<span>🛡️</span><span>Bayar Sekarang</span>`;
    btn.disabled = true; // default disabled, enable via updateTotals
    div.appendChild(btn);

    const terms = document.createElement('p');
    terms.className = 'terms-text';
    terms.textContent = 'Dengan melanjutkan pembayaran, kamu menyetujui S&K Asuransi Pengiriman & Proteksi.';
    div.appendChild(terms);

    return div;
}


// Render Checkout Page
export function renderCheckout(cartItems) {
    const app = document.getElementById('app');
    app.innerHTML = '';

    // LEFT SIDE
    const left = document.createElement('div');
    left.className = 'checkout-left';
    left.appendChild(AddressCard({ title: `Rumah - ${userData.name}`, address: userData.address }));

    // Group by store
    const stores = {};
    cartItems.forEach(item => {
        if (!stores[item.store_name]) stores[item.store_name] = [];
        stores[item.store_name].push(item);
    });

    for (const [storeName, products] of Object.entries(stores)) {
        const formattedProducts = products.map(p => ({
            image: p.main_image_path && p.main_image_path.includes('/public/uploads/products/') 
            ? p.main_image_path 
            : `/public/uploads/products/${p.main_image_path}`,
            name: p.product_name,
            desc: p.description,
            price: p.price,
            qty: p.quantity,
            stock: p.stock,
            deleted: p.deleted
        }));

        left.appendChild(OrderCard({
            storeName,
            products: formattedProducts,
            protection: { text: 'Proteksi Rusak Total 3 bulan', price: formatIDR(4500) },
            shipping: { type: 'Standard', price: formatIDR(9500), estimate: 'Estimasi tiba besok - 3 hari kedepan', insurance: `Asuransi Pengiriman ` + formatIDR(400) },
            notes: ''
        }));
    }

    // RIGHT SIDE
    const right = document.createElement('div');
    right.className = 'checkout-right';
    right.appendChild(SummaryCard({ totals: {}, balance: userData.balance || 0 }));

    // Layout
    const layout = document.createElement('div');
    layout.className = 'checkout-layout';
    layout.appendChild(left);
    layout.appendChild(right);
    app.appendChild(layout);

    // Event listeners
    document.querySelectorAll('.notes-input').forEach(input => {
        const counter = input.nextElementSibling;
        input.addEventListener('input', e => counter.textContent = `${e.target.value.length}/200`);
    });
    document.querySelectorAll('.shipping-selector').forEach(selector => {
        selector.addEventListener('click', e => {
            if (!e.target.closest('input[type="checkbox"]')) selector.classList.toggle('expanded');
        });
    });
    document.querySelectorAll('.protection-checkbox, .insurance-checkbox').forEach(cb => {
        cb.addEventListener('change', updateTotals);
    });

    document.querySelector('.btn-change').addEventListener('click', () => {
      window.location.href = '/edit-profile'
        // openChangeAddressModal(userData.address);
    });

    const checkoutBtn = document.querySelector('.btn-checkout');
    checkoutBtn.onclick = handleCheckout;
    updateTotals();
}

// Top Up Modal
function openTopUpModal(e) {
  console.log("Masuk top up modal")
      e.stopPropagation();
      const overlay = document.getElementById('overlay');
      overlay.innerHTML = `
          <div class="topup-popup" style="position:relative;">
              <button class="topup-popup-close" id="topupPopupCloseBtn">&times;</button>
              <div class="topup-popup-title">Top Up Balance</div>
              <input type="number" min="1" placeholder="Nominal Topup" class="topup-popup-input" id="topupPopupInput">
              <button type="button" class="topup-popup-confirm-btn" id="topupPopupConfirmBtn">Confirm</button>
          </div>
      `;
      overlay.classList.add('active');
      document.getElementById('topupPopupCloseBtn').onclick = function() {
          overlay.classList.remove('active');
      };
      document.getElementById('topupPopupConfirmBtn').onclick = function() {
          const input = document.getElementById('topupPopupInput');
          const nominal = parseInt(input.value, 10);
          if (isNaN(nominal) || nominal < 1) {
              showCustomAlert('error', 'Masukkan nominal topup yang valid!');
              return;
          }
          // AJAX POST ke endpoint navbar.php
          const xhr = new XMLHttpRequest();
          xhr.open('POST', '/app/controller/Layout/navbar.php', true);
          xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
          xhr.withCredentials = true;
          xhr.onload = function() {
              try {
                  const response = JSON.parse(xhr.responseText);
                  if (response.success) {
                      // Update balance di mobile setelah topup
                      var balanceElem = document.getElementById('mobileBalanceBtn');
                      if (balanceElem) {
                          balanceElem.textContent = 'Balance: Rp ' + window.formatRupiah(response.balance || 0);
                      }
                      showCustomAlert('success', 'Topup berhasil!');
                  } else {
                      showCustomAlert('error', response.message || 'Topup gagal!');
                  }
              } catch (err) {
                  showCustomAlert('error', 'Topup gagal!');
              }
              input.value = '';
              overlay.classList.remove('active');
          };
          xhr.onerror = function() {
              showCustomAlert('error', 'Network error!');
          };
          xhr.send('amount=' + encodeURIComponent(nominal));
      };
  };

// Update Total Harga
function updateTotals() {
    let totalPrice = 0, shippingCost = 0, protectionCost = 0;
    let canCheckout = true;

    cartItems.forEach(item => {
        if (item.deleted || item.quantity > item.stock) canCheckout = false;
        totalPrice += item.price * item.quantity;
    });

    document.querySelectorAll('.order-card').forEach(card => {
        const shippingCheckbox = card.querySelector('.insurance-checkbox');
        const protectionCheckbox = card.querySelector('.protection-checkbox');

        const shippingPrice = parseInt(card.querySelector('.shipping-header .shipping-type').textContent.replace(/[^0-9]/g, '')) || 0;
        shippingCost += shippingPrice;

        if (shippingCheckbox.checked) {
            const insurancePrice = parseInt(card.querySelector('.shipping-insurance label').textContent.replace(/[^0-9]/g, '')) || 0;
            shippingCost += insurancePrice;
        }

        if (protectionCheckbox.checked) {
            const protectionPrice = parseInt(card.querySelector('.protection-price').textContent.replace(/[^0-9]/g, '')) || 0;
            protectionCost += protectionPrice;
        }
    });

    const grandTotal = totalPrice + shippingCost + protectionCost;
    const balanceAfter = userData.balance - grandTotal;

    const summary = document.querySelector('.summary-card');
    if (!summary) return;

    summary.querySelector('.balance-value').textContent = formatIDR(userData.balance);

    // Balance setelah checkout
    let afterEl = summary.querySelector('.balance-after');
    if (!afterEl) {
        const afterDiv = document.createElement('div');
        afterDiv.className = 'balance-after-info';
        afterDiv.innerHTML = `
            <span class="balance-label">Saldo Setelah Checkout</span>
            <span class="balance-after">${formatIDR(balanceAfter)}</span>
        `;
        summary.querySelector('.balance-info').after(afterDiv);
    } else {
        afterEl.textContent = formatIDR(balanceAfter);
    }

    // Update summary
    summary.querySelectorAll('.summary-row')[0].querySelector('.summary-value').textContent = formatIDR(totalPrice);
    summary.querySelectorAll('.summary-row')[1].querySelector('.summary-value').textContent = formatIDR(shippingCost);
    summary.querySelectorAll('.summary-row')[2].querySelector('.summary-value').textContent = formatIDR(protectionCost);
    summary.querySelector('.summary-total span:nth-child(2)').textContent = formatIDR(grandTotal);

    // Checkout button
    const checkoutBtn = summary.querySelector('.btn-checkout');
    if (balanceAfter < 0 || !canCheckout) {
        checkoutBtn.classList.remove('active');
        checkoutBtn.classList.add('disabled');
        checkoutBtn.disabled = true;

        if (balanceAfter < 0 && !summary.querySelector('.topup-link')) {
            const topup = document.createElement('div');
            topup.className = 'topup-link';
            topup.innerHTML = `<a href="#" id="topupLink">Saldo tidak cukup. Top-up Balance</a>`;
            summary.querySelector('.balance-after-info').appendChild(topup);
            document.getElementById('topupLink').addEventListener('click', openTopUpModal);
        }
    } else {
        checkoutBtn.classList.add('active');
        checkoutBtn.classList.remove('disabled');
        checkoutBtn.disabled = false;
        summary.querySelectorAll('.topup-link').forEach(e => e.remove());
    }
}

async function handleCheckout() {
  const totalPrice = parseInt(document.querySelectorAll('.summary-row')[0].querySelector('.summary-value').textContent.replace(/[^0-9]/g, '')) || 0;
  const shippingCost = parseInt(document.querySelectorAll('.summary-row')[1].querySelector('.summary-value').textContent.replace(/[^0-9]/g, '')) || 0;
  const protectionCost = parseInt(document.querySelectorAll('.summary-row')[2].querySelector('.summary-value').textContent.replace(/[^0-9]/g, '')) || 0;

  const grandTotal = totalPrice + shippingCost + protectionCost;

  const res = await openConfirmCheckout(totalPrice, shippingCost, protectionCost, grandTotal);

  if (!res) {
    console.log("RETURN FALSE DEBUG");
    return;
  };

  console.log("lanjutan DEBUGF");
  const checkoutBtn = document.querySelector('.btn-checkout');
  checkoutBtn.disabled = true;
  checkoutBtn.innerText = 'Memproses...';
  
  console.log("cartItems: ", cartItems);
  console.log("Grand Total: ", grandTotal);

  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/app/controller/buyer/cart.php?action=checkout', true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  
  xhr.onload = function() {
    if (xhr.status === 200) {
      try {
        const res = JSON.parse(xhr.responseText);
        if (res.success) {
          userData.balance = res.remaining_balance; 
          
          if (window.GetBalanceAndUpdate) {
              window.GetBalanceAndUpdate('BUYER');
          }
          
          sessionStorage.removeItem('checkout_selected_items');
          showCustomAlert('success', `Checkout berhasil!\nTotal dibayar: ${formatIDR(res.total_paid)}\nSisa saldo: ${formatIDR(res.remaining_balance)}`);
          window.location.href = '/order-history';
        } else {
          showCustomAlert('error', 'Checkout gagal: ' + res.message);
          checkoutBtn.disabled = false;
          checkoutBtn.innerText = 'Bayar Sekarang';
        }
      } catch (err) {
        console.error('Error parsing response:', err);
        showCustomAlert('error', 'Terjadi kesalahan saat proses checkout.');
        checkoutBtn.disabled = false;
        checkoutBtn.innerText = 'Bayar Sekarang';
      }
    } else {
      console.error('Checkout failed:', xhr.status);
      showCustomAlert('error', 'Terjadi kesalahan saat proses checkout.');
      checkoutBtn.disabled = false;
      checkoutBtn.innerText = 'Bayar Sekarang';
    }
  };
  
  xhr.onerror = function() {
    console.error('Network error during checkout');
    showCustomAlert('error', 'Terjadi kesalahan saat proses checkout.');
    checkoutBtn.disabled = false;
    checkoutBtn.innerText = 'Bayar Sekarang';
  };
  
  xhr.send(JSON.stringify({ 
    cart: cartItems,
    total: grandTotal, 
    shippingAddress: userData.address
  }));
}

// Untuk confirm checkout
function openConfirmCheckout(totalPrice, shippingCost, protectionCost, grandTotal) {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.id = 'address-modal';

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Apakah kamu yakin ingin checkout?</h3>
            <p> <strong> Total tagihan: </strong> ${formatIDR(grandTotal)} </p>
            <span> <strong> Barang: </strong> ${formatIDR(totalPrice)} </span>
            <span> <strong> Ongkir: </strong>  ${formatIDR(shippingCost)} </span>
            <span> <strong> Proteksi: </strong>  ${formatIDR(protectionCost)} </span>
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
      console.log("YA DEBUG");
      resolve(true); 
    })
  })
}

// Modal buat Ubah Alamat
function openChangeAddressModal(currentAddress) {
    // Modal overlay
    const modal = document.createElement('div');
    modal.id = 'address-modal';

    modal.innerHTML = `
        <div class="modal-content">
            <h3>Ganti Alamat</h3>
            <textarea id="new-address" rows="4">${currentAddress}</textarea>
            <div class="modal-actions">
                <div>
                    <button id="cancel-address" class="btn-change">Batal</button>
                    <button id="save-address" class="btn-change">Simpan</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('cancel-address').addEventListener('click', () => modal.remove());
    document.getElementById('save-address').addEventListener('click', () => {
        const newAddress = document.getElementById('new-address').value.trim();
        if(!newAddress){
            showCustomAlert('error', 'Alamat tidak boleh kosong.');
            return;
        }

        // Kirim ke server
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/buyer/profile.php?action=update-address', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        
        xhr.onload = function() {
          if (xhr.status === 200) {
            try {
              const data = JSON.parse(xhr.responseText);
              console.log(newAddress)
              if(data.success){
                  userData.address = newAddress;
                  document.querySelector('.address-text').textContent = newAddress;
                  showCustomAlert('success', 'Alamat berhasil diperbarui!');
                  modal.remove();
              } else {
                  showCustomAlert('error', 'Gagal update alamat: ' + data.message);
              }
            } catch (err) {
              console.error('Error parsing response:', err);
              showCustomAlert('error', 'Terjadi kesalahan saat update alamat.');
            }
          } else {
            showCustomAlert('error', 'Terjadi kesalahan saat update alamat.');
          }
        };
        
        xhr.onerror = function() {
          console.error('Network error');
          showCustomAlert('error', 'Terjadi kesalahan saat update alamat.');
        };
        
        xhr.send(JSON.stringify({address: newAddress }));
    });
}
