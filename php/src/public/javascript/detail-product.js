window.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    
    let productData = null;
    console.log('id: ', id);

    if (!id) {
        document.body.innerHTML = "<h2>Product not found</h2>";
        return;
    }

    // ✅ HANYA SATU FETCH REQUEST
    fetch(`/app/controller/buyer/product.php?action=get&id=${id}`)
        .then(response => response.json())
        .then(data => {
            console.log("retrieved: ", data);
            if (data.success && data.data) {
                productData = data.data; // ✅ GUNAKAN data.data bukan data.info
                renderProduct(data.data);
            } else {
                console.error('Product not found:', data.message);
                document.body.innerHTML = '<h2>Product not found</h2>';
            }
        })
        .catch(error => {
            console.error('Error loading product:', error);
            document.body.innerHTML = '<h2>Error loading product</h2>';
        });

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
        document.getElementById("product-category").textContent = product.category_name; // ✅ Akan menampilkan multiple categories
        document.getElementById("shop-desc").textContent = product.store_description;

        if (!window.isAuthFlag) {
            const addCartButton = document.getElementById("btn-add-cart");
            addCartButton.textContent = "Login untuk Tambah ke Keranjang";
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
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
            window.location.href = '/login';
            return;
        }
        const quantityEl = document.getElementById('quantity');
        const qty = quantityEl.value;
        addToCart(qty);
    });

    // Add to Cart
    function addToCart(quantity) {
        fetch('/app/controller/buyer/cart.php?action=add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                product_id: id,
                quantity: quantity
            })
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showCustomAlert('success', "Item added to cart!");
                    console.log("Item added to cart: ", id, " with quantity ", quantity);
                } else {
                    showCustomAlert('error', "Failed to add item: " + data.message);
                }
            })
            .catch(err => console.error("Error adding to cart:", err));
    }

    document.querySelector('.see-shop-btn').addEventListener('click', () => {
        if (productData) {
            const url = `/shop?id=${productData.store_id}`;
            console.log(url);
            window.location.href = url;
        }
    });
});