DROP TABLE IF EXISTS "order_items";
DROP TABLE IF EXISTS "order";
DROP TYPE IF EXISTS order_status;
DROP TABLE IF EXISTS "cart_item";
DROP TABLE IF EXISTS "category_item";
DROP TABLE IF EXISTS "category";
DROP TABLE IF EXISTS "product";
DROP TABLE IF EXISTS "store";
DROP TABLE IF EXISTS "user";
DROP TABLE IF EXISTS "migrations";
CREATE TYPE order_status AS ENUM (
    'waiting_approval',
    'approved',
    'rejected',
    'on_delivery',
    'received'
);
CREATE TABLE "user" (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) CHECK (role IN ('BUYER', 'SELLER')) NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    balance INT DEFAULT 0 CHECK (balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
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

-- Auction table
CREATE TABLE "auction" (
    auction_id SERIAL PRIMARY KEY,
    product_id INT NOT NULL,
    starting_price INT NOT NULL CHECK (starting_price >= 0),
    current_price INT NOT NULL CHECK (current_price >= 0),
    min_increment INT NOT NULL CHECK (min_increment > 0),
    quantity INT NOT NULL CHECK (quantity > 0),
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) CHECK (status IN ('SCHEDULED', 'AKTIF', 'BERAKHIR', 'CANCELLED')) DEFAULT 'SCHEDULED',
    winner_id INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (product_id) REFERENCES "product"(product_id),
    FOREIGN KEY (winner_id) REFERENCES "user"(user_id)
);

-- Bid table
CREATE TABLE "auction_bids" (
    bid_id SERIAL PRIMARY KEY,
    auction_id INT NOT NULL,
    bidder_id INT NOT NULL,
    bid_amount INT NOT NULL CHECK (bid_amount > 0),
    bid_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (auction_id) REFERENCES "auction"(auction_id),
    FOREIGN KEY (bidder_id) REFERENCES "user"(user_id)
);

-- Index auction and bids
CREATE INDEX idx_auction_status ON "auction"(status);
CREATE INDEX idx_auction_product ON "auction"(product_id);
CREATE INDEX idx_bid_auction ON "auction_bids"(auction_id);
CREATE INDEX idx_bid_user ON "auction_bids"(bidder_id);