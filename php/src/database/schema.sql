DROP TABLE IF EXISTS "review_images";
DROP TABLE IF EXISTS "review_responses";
DROP TABLE IF EXISTS "reviews";
DROP TABLE IF EXISTS "auction_bids";
DROP TABLE IF EXISTS "auctions";
DROP TABLE IF EXISTS "chat_messages";
DROP TABLE IF EXISTS "chat_room";
DROP TABLE IF EXISTS "order_items";
DROP TABLE IF EXISTS "order";
DROP TABLE IF EXISTS "cart_item";
DROP TABLE IF EXISTS "category_item";
DROP TABLE IF EXISTS "product";
DROP TABLE IF EXISTS "category";
DROP TABLE IF EXISTS "store";
DROP TABLE IF EXISTS "push_subscriptions";
DROP TABLE IF EXISTS "push_preferences";
DROP TABLE IF EXISTS "user_feature_access";
DROP TABLE IF EXISTS "payment_transactions";
DROP TABLE IF EXISTS "webhook_logs";
DROP TABLE IF EXISTS "user";
DROP TABLE IF EXISTS "migrations";
DROP TYPE IF EXISTS order_status;
DROP TYPE IF EXISTS user_role;
DROP TYPE IF EXISTS auction_status;
DROP TYPE IF EXISTS message_type;
DROP TYPE IF EXISTS feature_name;
CREATE TYPE order_status AS ENUM (
    'waiting_approval',
    'approved',
    'rejected',
    'on_delivery',
    'received'
);
CREATE TYPE user_role AS ENUM ('BUYER', 'SELLER', 'ADMIN');
CREATE TYPE auction_status AS ENUM ('scheduled', 'active', 'ended', 'cancelled');
CREATE TYPE message_type AS ENUM ('text', 'image', 'item_preview');
CREATE TYPE feature_name AS ENUM (
    'checkout_enabled',
    'chat_enabled',
    'auction_enabled'
);
CREATE TABLE "user" (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role user_role NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    balance INT DEFAULT 0 CHECK (balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_user_role ON "user"(role);
CREATE TABLE "store" (
    store_id SERIAL PRIMARY KEY,
    user_id INT UNIQUE NOT NULL,
    store_name VARCHAR(255) UNIQUE NOT NULL,
    store_description TEXT,
    store_logo_path VARCHAR(255),
    balance INT DEFAULT 0 CHECK (balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (user_id) REFERENCES "user"(user_id)
);
CREATE TABLE "product" (
    product_id SERIAL PRIMARY KEY,
    store_id INT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    description TEXT,
    price INT NOT NULL CHECK (price >= 0),
    stock INT NOT NULL CHECK (stock >= 0),
    main_image_path VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    search_vector tsvector,
    FOREIGN KEY (store_id) REFERENCES "store"(store_id)
);
CREATE TABLE "category" (
    category_id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL
);
CREATE TABLE "category_item" (
    category_id INT NOT NULL,
    product_id INT NOT NULL,
    PRIMARY KEY (category_id, product_id),
    FOREIGN KEY (category_id) REFERENCES "category"(category_id),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id)
);
CREATE TABLE "cart_item" (
    cart_item_id SERIAL PRIMARY KEY,
    buyer_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (buyer_id) REFERENCES "user"(user_id),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id)
);
CREATE TABLE "order" (
    order_id SERIAL PRIMARY KEY,
    buyer_id INT NOT NULL,
    store_id INT NOT NULL,
    total_price INT NOT NULL CHECK (total_price >= 0),
    shipping_address TEXT NOT NULL,
    status order_status DEFAULT 'waiting_approval',
    reject_reason TEXT,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    delivery_time TIMESTAMP WITH TIME ZONE,
    received_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (buyer_id) REFERENCES "user"(user_id),
    FOREIGN KEY (store_id) REFERENCES "store"(store_id)
);
CREATE TABLE "order_items" (
    order_item_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    price_at_order INT NOT NULL CHECK (price_at_order >= 0),
    subtotal INT NOT NULL CHECK (subtotal >= 0),
    FOREIGN KEY (order_id) REFERENCES "order"(order_id),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id)
);
CREATE TABLE "auctions" (
    auction_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL,
    starting_price INT NOT NULL CHECK (starting_price >= 0),
    current_price INT DEFAULT 0 CHECK (current_price >= 0),
    min_increment INT NOT NULL CHECK (min_increment > 0),
    quantity INT NOT NULL CHECK (quantity > 0),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    status auction_status DEFAULT 'scheduled',
    winner_id INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id),
    FOREIGN KEY (winner_id) REFERENCES "user"(user_id)
);
CREATE INDEX idx_auctions_product_id ON "auctions"(product_id);
CREATE INDEX idx_auctions_status ON "auctions"(status);
CREATE INDEX idx_auctions_start_time ON "auctions"(start_time);
CREATE INDEX idx_auctions_end_time ON "auctions"(end_time);
CREATE TABLE "auction_bids" (
    bid_id SERIAL PRIMARY KEY,
    auction_id INT NOT NULL,
    bidder_id INT NOT NULL,
    bid_amount INT NOT NULL CHECK (bid_amount > 0),
    bid_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (auction_id) REFERENCES "auctions"(auction_id),
    FOREIGN KEY (bidder_id) REFERENCES "user"(user_id)
);
CREATE INDEX idx_auction_bids_auction_id ON "auction_bids"(auction_id);
CREATE INDEX idx_auction_bids_bidder_id ON "auction_bids"(bidder_id);
CREATE INDEX idx_auction_bids_bid_time ON "auction_bids"(bid_time);
CREATE TABLE "chat_room" (
    store_id INT NOT NULL,
    buyer_id INT NOT NULL,
    last_message_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (store_id, buyer_id),
    FOREIGN KEY (store_id) REFERENCES "store"(store_id),
    FOREIGN KEY (buyer_id) REFERENCES "user"(user_id)
);
CREATE INDEX idx_chat_room_store_id ON "chat_room"(store_id);
CREATE INDEX idx_chat_room_buyer_id ON "chat_room"(buyer_id);
CREATE INDEX idx_chat_room_last_message_at ON "chat_room"(last_message_at);
CREATE TABLE "chat_messages" (
    message_id SERIAL PRIMARY KEY,
    store_id INT NOT NULL,
    buyer_id INT NOT NULL,
    sender_id INT NOT NULL,
    message_type message_type NOT NULL,
    content TEXT,
    product_id INT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (store_id, buyer_id) REFERENCES "chat_room"(store_id, buyer_id),
    FOREIGN KEY (sender_id) REFERENCES "user"(user_id),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id)
);
CREATE INDEX idx_chat_messages_store_buyer ON "chat_messages"(store_id, buyer_id);
CREATE INDEX idx_chat_messages_sender_id ON "chat_messages"(sender_id);
CREATE INDEX idx_chat_messages_created_at ON "chat_messages"(created_at);
CREATE TABLE "push_subscriptions" (
    subscription_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh_key VARCHAR(255) NOT NULL,
    auth_key VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (user_id) REFERENCES "user"(user_id)
);
CREATE INDEX idx_push_subscriptions_user_id ON "push_subscriptions"(user_id);
CREATE TABLE "push_preferences" (
    user_id INT PRIMARY KEY,
    chat_enabled BOOLEAN DEFAULT TRUE,
    auction_enabled BOOLEAN DEFAULT TRUE,
    order_enabled BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (user_id) REFERENCES "user"(user_id)
);
CREATE TABLE "user_feature_access" (
    access_id SERIAL PRIMARY KEY,
    user_id INT,
    feature_name feature_name NOT NULL,
    is_enabled BOOLEAN DEFAULT TRUE,
    reason TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (user_id) REFERENCES "user"(user_id)
);
CREATE INDEX idx_user_feature_access_user_id ON "user_feature_access"(user_id);
CREATE INDEX idx_user_feature_access_feature_name ON "user_feature_access"(feature_name);
CREATE OR REPLACE FUNCTION product_search_vector_update() RETURNS trigger AS $$ BEGIN NEW.search_vector := to_tsvector(
        'indonesian',
        coalesce(NEW.product_name, '') || ' ' || coalesce(NEW.description, '')
    ) || to_tsvector(
        'english',
        coalesce(NEW.product_name, '') || ' ' || coalesce(NEW.description, '')
    );
RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER product_search_vector_trigger BEFORE
INSERT
    OR
UPDATE ON "product" FOR EACH ROW EXECUTE FUNCTION product_search_vector_update();
CREATE INDEX product_search_vector_idx ON "product" USING GIN (search_vector);
-- Payment transactions table
CREATE TABLE IF NOT EXISTS payment_transactions (
    transaction_id SERIAL PRIMARY KEY,
    order_id VARCHAR(100) UNIQUE NOT NULL,
    -- Midtrans order_id
    user_id INTEGER REFERENCES "user"(user_id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL,
    -- 'topup' or 'order'
    reference_id INTEGER,
    -- order_id atau NULL untuk topup
    amount INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    -- pending, success, failed, expired
    payment_type VARCHAR(50),
    -- credit_card, gopay, bank_transfer, dll
    snap_token TEXT,
    snap_redirect_url TEXT,
    midtrans_transaction_id VARCHAR(255),
    midtrans_transaction_status VARCHAR(50),
    midtrans_fraud_status VARCHAR(50),
    raw_notification TEXT,
    -- Store raw webhook data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP
);
-- Webhook logs for debugging & idempotency
CREATE TABLE IF NOT EXISTS webhook_logs (
    log_id SERIAL PRIMARY KEY,
    order_id VARCHAR(100) NOT NULL,
    signature_key VARCHAR(255),
    status_code VARCHAR(10),
    transaction_status VARCHAR(50),
    raw_data TEXT,
    is_processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Prevent double processing
    UNIQUE(order_id, signature_key)
);
-- Indexes for performance
CREATE INDEX idx_payment_transactions_user_id ON payment_transactions(user_id);
CREATE INDEX idx_payment_transactions_order_id ON payment_transactions(order_id);
CREATE INDEX idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX idx_webhook_logs_order_id ON webhook_logs(order_id);
CREATE INDEX idx_webhook_logs_created_at ON webhook_logs(created_at);

-- 1. Tabel Reviews
CREATE TABLE "reviews" (
    review_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT NOT NULL, -- Buyer
    order_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT, -- Max 500 chars (divalidasi di app level)
    is_hidden BOOLEAN DEFAULT FALSE, -- Untuk moderasi admin
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id),
    FOREIGN KEY (user_id) REFERENCES "user"(user_id),
    FOREIGN KEY (order_id) REFERENCES "order"(order_id),
    CONSTRAINT unique_review_per_order_product UNIQUE (order_id, product_id)
);

-- 2. Tabel Review Images (Max 3 per review)
CREATE TABLE "review_images" (
    image_id SERIAL PRIMARY KEY,
    review_id INT NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    FOREIGN KEY (review_id) REFERENCES "reviews"(review_id) ON DELETE CASCADE
);

-- 3. Tabel Review Responses (Balasan Seller/Admin)
CREATE TABLE "review_responses" (
    response_id SERIAL PRIMARY KEY,
    review_id INT NOT NULL,
    user_id INT NOT NULL, -- Bisa Admin atau Seller
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (review_id) REFERENCES "reviews"(review_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES "user"(user_id)
);

-- 4. Alter Product Table untuk caching performa
ALTER TABLE "product" ADD COLUMN average_rating DECIMAL(3,2) DEFAULT 0;
ALTER TABLE "product" ADD COLUMN review_count INT DEFAULT 0;

-- 5. Trigger Function untuk Auto-Update Rating
CREATE OR REPLACE FUNCTION update_product_rating_stats() RETURNS TRIGGER AS $$
BEGIN
    UPDATE "product"
    SET 
        average_rating = (SELECT COALESCE(AVG(rating), 0) FROM "reviews" WHERE product_id = NEW.product_id AND is_hidden = FALSE),
        review_count = (SELECT COUNT(*) FROM "reviews" WHERE product_id = NEW.product_id AND is_hidden = FALSE)
    WHERE product_id = NEW.product_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_rating
AFTER INSERT OR UPDATE OR DELETE ON "reviews"
FOR EACH ROW EXECUTE FUNCTION update_product_rating_stats();