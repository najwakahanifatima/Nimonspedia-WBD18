window.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    let productData = null;
    console.log('id: ', id);

    function showSkeleton() {
        const skeleton = document.querySelector('.product-skeleton');
        const detail = document.querySelector('.product-detail');

        skeleton.classList.add('active');
        skeleton.classList.remove('hidden');

        detail.classList.add('hidden');
        detail.classList.remove('active');
    }

    function hideSkeleton() {
        const skeleton = document.querySelector('.product-skeleton');
        const detail = document.querySelector('.product-detail');

        skeleton.classList.add('hidden');
        skeleton.classList.remove('active');

        detail.classList.add('active');
        detail.classList.remove('hidden');
    }


    showSkeleton();


    if (!id) {
        document.body.innerHTML = "<h2>Product not found</h2>";
        return;
    }

    const xhr = new XMLHttpRequest();
        xhr.open("GET", `/app/controller/buyer/product.php?action=get&id=${id}`, true);
        xhr.onload = function () {
            if (xhr.status === 200) {
                try {
                const data = JSON.parse(xhr.responseText);
                console.log("retrieved: ", data.data);
                    if (data.success && data.data) {
                        productData = data.data;
                        renderProduct(data.data);
                        hideSkeleton();
                    } else {
                        document.body.innerHTML = "<h2>Product not found</h2>";
                    }
                    console.log("debug")
                } catch (err) {
                    console.error("Invalid JSON:", xhr.responseText);
                    hideSkeleton();
                }
        }
        };
    xhr.send();

    // Render Product
    function renderProduct(product) {
        const image_path = product.main_image_path && product.main_image_path.includes('/public/uploads/products/') 
            ? product.main_image_path 
            : `/public/uploads/products/${product.main_image_path}`;
        const store_logo_path = product.store_logo_path && product.store_logo_path.includes('/public/uploads/store_logo/') 
        ? product.store_logo_path 
        : `/public/uploads/store_logo/${product.store_logo_path}`;
        
        document.getElementById("product-image").src = image_path;
        document.getElementById("product-title").textContent = product.product_name;
        document.getElementById("product-description").innerHTML = product.description || "";
        document.getElementById("product-price").textContent = `Rp${parseFloat(product.price).toLocaleString('id-ID')}`;
        document.getElementById("product-stock").textContent = `${product.stock}`;
        document.getElementById("subtotal").textContent = `Rp${parseFloat(product.price).toLocaleString('id-ID')}`;

        document.getElementById("shop-logo").src = store_logo_path;
        document.getElementById("shop-name").textContent = product.store_name;
        document.getElementById("product-category").textContent = product.category_name; 
        // document.getElementById("shop-desc").textContent = product.store_description;
        if (product.store_description && product.store_description.includes('<p>')) {
            document.getElementById("shop-desc").innerHTML = product.store_description;
        } else {
            document.getElementById("shop-desc").textContent = product.store_description || '';
        }

        if (!window.isAuthFlag) {
            const addCartButton = document.getElementById("btn-add-cart");
            addCartButton.textContent = "Login untuk Tambah ke Keranjang";
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
        }

        if (window.isAuthFlag && window.user.role === "SELLER") {
            console.log("DEBUG seller");
            const addCartButton = document.getElementById("btn-add-cart");
            addCartButton.textContent = "Login sebagai BUYER";
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
        }

        if (product.stock <= 0) {
            const addCartButton = document.getElementById("btn-add-cart");
            addCartButton.textContent = "Stok Produk Habis"
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
            addCartButton.classList.add('disabled');
        }

    }

    // Quantity Controls
    document.getElementById('decrease').addEventListener('click', () => {
        const qtyInput = document.getElementById('quantity');
        const currentQty = parseInt(qtyInput.value);
        if (currentQty > 1) {
            qtyInput.value = currentQty - 1;
            updateSubtotal();
        }
    });

    document.getElementById('increase').addEventListener('click', () => {
        const qtyInput = document.getElementById('quantity');
        const currentQty = parseInt(qtyInput.value);
        if (productData && currentQty < productData.stock) {
            qtyInput.value = currentQty + 1;
            updateSubtotal();
        }
    });

    document.getElementById('quantity').addEventListener('change', (e) => {
        let qty = parseInt(e.target.value);
        if (isNaN(qty) || qty < 1) {
            qty = 1;
        } else if (productData && qty > productData.stock) {
            qty = productData.stock;
        }
        e.target.value = qty;
        updateSubtotal();
    });

    // Update subtotal
    function updateSubtotal() {
        if (!productData) return;
        
        const qtyEl = document.getElementById('quantity');
        let qty = parseInt(qtyEl.value);
        if (isNaN(qty) || qty <= 0) {
            qty = 1;
            qtyEl.value = 1;
        }
        const subtotal = productData.price * qty;
        document.getElementById('subtotal').textContent = formatCurrency(subtotal);
    }

    function formatCurrency(amount) {
        return 'Rp' + amount.toLocaleString('id-ID');
    }

    // Tab Switching
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');

            document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
            const targetTab = e.target.getAttribute('data-tab');

            const targetPane = document.getElementById(`${targetTab}-tab`);
            if (targetPane) {
                targetPane.classList.add('active');
            }
        });
    });

    document.getElementById('btn-add-cart').addEventListener('click', () => {
        if (!window.isAuthFlag) {
            showCustomAlert('error', "Anda harus login untuk memasukkan item ke keranjang.");
            setTimeout(() => {
                window.location.href = '/login';
            }, 1000);
            return;
        }

        if (window.isAuthFlag && window.user.role == "SELLER") {
            showCustomAlert('error', "Silakan logout dan login dengan akun BUYER untuk memasukkan item ke keranjang.");
            return;
        }
        const quantityEl = document.getElementById('quantity');
        const qty = quantityEl.value;
        addToCart(qty);
    });

    // Add to Cart
    function addToCart(quantity) {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/app/controller/buyer/cart.php?action=add', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.success) {
                        showCustomAlert('success', `${quantity} item ${productData.product_name} telah ditambahkan ke keranjang!`);
                        console.log("Item added to cart: ", id, " with quantity ", quantity);
                    } else {
                        showCustomAlert('error', "Failed to add item: " + data.message);
                    }
                } catch (err) {
                    console.error("Error parsing response:", err);
                    showCustomAlert('error', "Terjadi kesalahan saat menambah ke keranjang");
                }
            } else {
                console.error("Add to cart failed:", xhr.status);
                showCustomAlert('error', "Terjadi kesalahan saat menambah ke keranjang");
            }
        };
        
        xhr.onerror = function() {
            console.error("Network error adding to cart");
            showCustomAlert('error', "Terjadi kesalahan saat menambah ke keranjang");
        };
        
        xhr.send(JSON.stringify({ 
            product_id: id,
            quantity: quantity
        }));
    }

    document.querySelector('.see-shop-btn').addEventListener('click', () => {
        if (productData) {
            const url = `/shop?id=${productData.store_id}`;
            console.log(url);
            window.location.href = url;
        }
    });
});