// Custom confirmation modal
function fetchCheckoutStatus(userId, callback) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', `/api/node/admin/feature-access/user/${userId}/feature/CHECKOUT`, true);
    xhr.withCredentials = true;
    xhr.onload = function() {
        if (xhr.status === 200) {
            try {
                var response = JSON.parse(xhr.responseText);
                console.log('Checkout status response:', response); // Debug log
                if (response.isEnabled !== undefined) {
                    callback(response.isEnabled);
                } else {
                    console.error('Unexpected response structure:', response);
                    callback(false);
                }
            } catch (e) {
                console.error('Error parsing checkout status:', e);
                callback(false);
            }
        } else {
            console.error('HTTP error fetching checkout status:', xhr.status);
            callback(false);
        }
    };
    xhr.onerror = function() {
        console.error('Network error fetching checkout status');
        callback(false);
    };
    xhr.send();
}

function showConfirmationModal(title, message) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        const modal = document.createElement('div');
        modal.style.cssText = `
            background: white;
            border-radius: 12px;
            padding: 24px;
            max-width: 400px;
            width: 90%;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        `;

        modal.innerHTML = `
            <h3 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 600; color: #1f2937;">${title}</h3>
            <p style="margin: 0 0 20px 0; font-size: 14px; color: #6b7280; line-height: 1.5; white-space: pre-line;">${message}</p>
            <div style="display: flex; gap: 12px; justify-content: flex-end;">
                <button id="modal-cancel" style="
                    padding: 8px 16px;
                    border: 1px solid #d1d5db;
                    background: white;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #374151;
                    cursor: pointer;
                    transition: all 0.2s;
                ">Batal</button>
                <button id="modal-confirm" style="
                    padding: 8px 16px;
                    border: none;
                    background: #10b981;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                    transition: all 0.2s;
                ">Ya, Kirim</button>
            </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const cancelBtn = modal.querySelector('#modal-cancel');
        const confirmBtn = modal.querySelector('#modal-confirm');

        cancelBtn.addEventListener('mouseenter', () => {
            cancelBtn.style.background = '#f3f4f6';
        });
        cancelBtn.addEventListener('mouseleave', () => {
            cancelBtn.style.background = 'white';
        });

        confirmBtn.addEventListener('mouseenter', () => {
            confirmBtn.style.background = '#059669';
        });
        confirmBtn.addEventListener('mouseleave', () => {
            confirmBtn.style.background = '#10b981';
        });

        // Handle close
        const closeModal = (result) => {
            document.body.removeChild(overlay);
            resolve(result);
        };

        cancelBtn.addEventListener('click', () => closeModal(false));
        confirmBtn.addEventListener('click', () => closeModal(true));
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal(false);
        });
    });
}

window.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    let productData = null;
    console.log('id: ', id);

    let currentPage = 1;
    
    async function loadReviews() {
        if (!id) return;
        try {
            const res = await fetch(`/api/reviews/list?product_id=${id}&page=${currentPage}`);
            const data = await res.json();
            
            if (data.success) {
                // Update stats header (hanya page 1)
                if (currentPage === 1) {
                    const sum = data.data.summary;
                    document.getElementById('review-stats').innerHTML = `
                        <div style="display:flex; align-items:center; gap:10px;">
                            <span style="font-size:2rem; font-weight:bold; color:#ffc107;">★ ${sum.average_rating || '0.0'}</span>
                            <span style="color:#666;">(${sum.review_count || 0} Ulasan)</span>
                        </div>
                    `;
                }

                const container = document.getElementById('reviews-container');
                if (currentPage === 1 && data.data.reviews.length === 0) {
                    container.innerHTML = '<p style="color:#888; font-style:italic;">Belum ada ulasan untuk produk ini.</p>';
                    return;
                }

                data.data.reviews.forEach(review => {
                    // Images
                    let imgsHTML = '';
                    if(review.images && review.images.length > 0) {
                        imgsHTML = `<div class="review-imgs" style="margin-top:5px;">
                            ${review.images.map(src => `<img src="${src}" style="width:50px; height:50px; object-fit:cover;">`).join('')}
                        </div>`;
                    }
                    
                    // Responses
                    let respHTML = '';
                    if(review.responses && review.responses.length > 0) {
                        review.responses.forEach(resp => {
                            respHTML += `<div class="seller-reply">
                                <strong>${resp.role} (${resp.responder_name}):</strong> ${resp.comment}
                            </div>`;
                        });
                    }

                    const html = `
                    <div class="review-card">
                        <div class="review-header">
                            <strong>${review.buyer_name}</strong>
                            <span style="color:#999; font-size:0.8em;">${new Date(review.created_at).toLocaleDateString()}</span>
                        </div>
                        <div class="stars">${'★'.repeat(review.rating)}<span style="color:#ddd;">${'★'.repeat(5-review.rating)}</span></div>
                        <p style="margin:5px 0;">${review.comment}</p>
                        ${imgsHTML}
                        ${respHTML}
                    </div>`;
                    container.insertAdjacentHTML('beforeend', html);
                });

                // Load More Button
                const btn = document.getElementById('load-more-reviews');
                if (data.data.reviews.length < 5) {
                    btn.style.display = 'none';
                } else {
                    btn.style.display = 'block';
                    btn.onclick = () => { currentPage++; loadReviews(); };
                }
            }
        } catch(err) { console.error("Review load error", err); }
    }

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
                        loadReviews();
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

        const chatButton = document.getElementById("btn-chat");
        const addCartButton = document.getElementById("btn-add-cart");
        const auctionBtn = document.getElementById('btn-auction');

        if (!window.isAuthFlag) {
            addCartButton.textContent = "Login untuk Tambah ke Keranjang";
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
            chatButton.style.display = "none";
        }

        if (window.isAuthFlag && window.user.role === "SELLER") {
            console.log("DEBUG seller");
            const addCartButton = document.getElementById("btn-add-cart");
            addCartButton.textContent = "Login sebagai BUYER";
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
            chatButton.style.display = "none";
        }

        if (product.stock <= 0) {
            const addCartButton = document.getElementById("btn-add-cart");
            addCartButton.textContent = "Stok Produk Habis"
            addCartButton.classList.remove('btn-cart');
            addCartButton.classList.add('btn-inactive-cart');
            addCartButton.classList.add('disabled');
        }

        if (window.isAuthFlag && window.user.role === "BUYER") {
            chatButton.style.display = "flex";
        }

        if (product.auction) {
            const auction = product.auction;
            
            // Show auction button
            auctionBtn.style.display = 'flex';
            
            // Update button text & style based on status
            if (auction.status === 'active') {
                auctionBtn.innerHTML = 'Ikut Lelang Sekarang!';
                
                // Add "Lelang Berlangsung" badge
                const existingBadge = document.querySelector('.auction-badge');
                if (!existingBadge) {
                    const badge = document.createElement('div');
                    badge.className = 'auction-badge active';
                    badge.innerHTML = 'Lelang Sedang Berlangsung!';
                    auctionBtn.parentElement.insertBefore(badge, auctionBtn);
                }
            } else if (auction.status === 'scheduled') {
                const startTime = new Date(auction.start_time);
                const formattedDate = startTime.toLocaleDateString('id-ID', { 
                    day: 'numeric', 
                    month: 'short', 
                    year: 'numeric' 
                });
                const formattedTime = startTime.toLocaleTimeString('id-ID', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                });
                
                auctionBtn.innerHTML = `Lihat Lelang`;
                
                // Add "Lelang Dimulai" badge
                const existingBadge = document.querySelector('.auction-badge');
                if (!existingBadge) {
                    const badge = document.createElement('div');
                    badge.className = 'auction-badge scheduled';
                    badge.innerHTML = `Lelang Dimulai ${formattedDate} ${formattedTime}`;
                    auctionBtn.parentElement.insertBefore(badge, auctionBtn);
                }
            }
            
            // Click handler - redirect to auction detail
            auctionBtn.addEventListener('click', () => {
                window.location.href = `/auctions/${auction.auction_id}`;
            });
            
        } else {
            // No auction - hide button & badge
            auctionBtn.style.display = 'none';
            
            const existingBadge = document.querySelector('.auction-badge');
            if (existingBadge) {
                existingBadge.remove();
            }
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

        // Check checkout feature status
        fetchCheckoutStatus(window.user.user_id, function(enabled) {
            if (!enabled) {
                window.location.href = `/disabled?feature=CHECKOUT&userId=${window.user.user_id}`;
                return;
            }

            const quantityEl = document.getElementById('quantity');
            const qty = quantityEl.value;
            addToCart(qty);
        });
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

    // Chat button - Send item preview
    document.getElementById('btn-chat').addEventListener('click', async () => {
        if (!window.isAuthFlag) {
            showCustomAlert('error', "Anda harus login untuk mengirim pesan.");
            setTimeout(() => {
                window.location.href = '/login';
            }, 1000);
            return;
        }

        if (window.user.role !== 'BUYER') {
            showCustomAlert('error', "Fitur chat hanya tersedia untuk BUYER.");
            return;
        }

        if (!productData) {
            showCustomAlert('error', "Data produk tidak tersedia.");
            return;
        }

        // Show confirmation modal
        const confirmed = await showConfirmationModal(
            'Kirim Produk ke Chat',
            `Kirim produk "${productData.product_name}" ke chat toko?\n\nAnda akan diarahkan ke halaman chat dan produk akan dikirim sebagai pesan.`
        );

        if (!confirmed) {
            return;
        }

        try {
            // Show loading state
            const chatBtn = document.getElementById('btn-chat');
            const originalText = chatBtn.textContent;
            chatBtn.disabled = true;
            chatBtn.textContent = 'Membuat chat room...';

            // Create or get chat room
            const createRoomResponse = await fetch(
                `/api/chat/rooms/${productData.store_id}/${window.user.user_id}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                }
            );

            if (!createRoomResponse.ok) {
                throw new Error('Gagal membuat ruang chat');
            }

            const roomData = await createRoomResponse.json();
            console.log('Chat room created/retrieved:', roomData);

            // Prepare item preview data
            const itemPreviewData = {
                product_id: productData.product_id,
                product_name: productData.product_name,
                price: productData.price,
                image: productData.main_image_path && productData.main_image_path.includes('/public/uploads/products/')
                    ? productData.main_image_path
                    : `/public/uploads/products/${productData.main_image_path}`,
                stock: productData.stock,
            };

            // Store item preview in sessionStorage
            sessionStorage.setItem('pendingItemPreview', JSON.stringify({
                storeId: productData.store_id,
                buyerId: window.user.user_id,
                productData: itemPreviewData,
            }));

            chatBtn.textContent = 'Mengarahkan ke chat...';
            await new Promise(resolve => setTimeout(resolve, 300));

            // Redirect to chat page
            window.location.href = '/chat';

        } catch (error) {
            console.error('Error sending item preview:', error);
            showCustomAlert('error', 'Gagal mengirim produk ke chat. Silakan coba lagi.');

            // Reset button state
            const chatBtn = document.getElementById('btn-chat');
            chatBtn.disabled = false;
            chatBtn.textContent = 'Chat Toko tentang Produk';
        }
    });
    });

    if (window.isAuthFlag && window.user.role === 'BUYER') {
        fetchCheckoutStatus(window.user.user_id, function(enabled) {
            const btn = document.getElementById('btn-add-cart');
            if (!enabled) {
                btn.disabled = true;
                btn.textContent = 'Checkout Dimatikan';
                btn.style.opacity = '0.5';
                btn.style.cursor = 'not-allowed';
            }
        });
    }