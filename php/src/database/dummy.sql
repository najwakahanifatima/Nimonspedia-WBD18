-- ============================
-- USERS (10 rows)
-- ============================
INSERT INTO "user" (email, password, role, name, address, balance)
VALUES
('alice@example.com', 'pass1', 'SELLER', 'Alice Carter', '123 Maple St', 5000),
('bob@example.com', 'pass2', 'SELLER', 'Bob Smith', '456 Oak Ave', 8000),
('charlie@example.com', 'pass3', 'SELLER', 'Charlie Johnson', '789 Pine Rd', 10000),
('diana@example.com', 'pass4', 'SELLER', 'Diana Rivera', '22 Elm St', 7000),
('edward@example.com', 'pass5', 'SELLER', 'Edward Lee', '90 Cedar Blvd', 9000),
('fiona@example.com', 'pass6', 'BUYER', 'Fiona Adams', '12 Birch Dr', 3000),
('george@example.com', 'pass7', 'BUYER', 'George Brown', '88 Oak St', 2000),
('helen@example.com', 'pass8', 'BUYER', 'Helen Stewart', '45 Willow Ave', 4000),
('ian@example.com', 'pass9', 'BUYER', 'Ian Torres', '77 Poplar Ct', 2500),
('julia@example.com', 'pass10', 'BUYER', 'Julia White', '99 Cypress Ln', 3500);

-- ============================
-- STORES (5 rows, tied to SELLER users)
-- ============================
INSERT INTO "store" (user_id, store_name, store_description, balance, store_logo_path)
VALUES
(1, 'Alice Boutique', 'Handmade fashion and jewelry', 15000, '1.jpg'),
(2, 'Bob Gadgets', 'Modern electronics and accessories', 25000, '2.jpg'),
(3, 'Charlie Books', 'Books and stationery', 18000, '3.jpg'),
(4, 'Diana Home', 'Home decor and kitchenware', 22000, '4.jpg'),
(5, 'Edward Outdoors', 'Camping and outdoor gear', 27000, '5.jpg');

-- ============================
-- CATEGORIES (8 rows)
-- ============================
INSERT INTO "category" (name)
VALUES
('Fashion'),
('Electronics'),
('Books'),
('Home & Living'),
('Sports'),
('Beauty'),
('Toys'),
('Food & Drinks');

-- ============================
-- PRODUCTS (15 rows)
-- ============================
INSERT INTO "product" (store_id, product_name, description, price, stock, main_image_path)
VALUES
(1, 'Cotton T-Shirt', 'Soft cotton shirt for daily wear', 20000, 50, '1.jpg'),
(1, 'Summer Dress', 'Floral dress for warm days', 45000, 20, '2 .jpg'),
(1, 'Handmade Necklace', 'Unique artisan necklace', 30000, 15,'3.jpg'),
(2, 'Wireless Mouse', 'Ergonomic wireless mouse', 25000, 40, '4.jpg'),
(2, 'Mechanical Keyboard', 'RGB keyboard with tactile keys', 85000, 25, '5.jpg'),
(2, 'Bluetooth Speaker', 'Portable mini speaker', 60000, 30, '6.jpg'),
(3, 'Notebook Set', '3-pack of stylish notebooks', 10000, 60, '7.jpg'),
(3, 'Fountain Pen', 'Luxury ink pen', 25000, 20, '8.jpg'),
(3, 'Fiction Novel', 'Best-selling storybook', 40000, 15, '9.jpg'),
(4, 'Ceramic Vase', 'Decorative home vase', 35000, 10, '10.jpg'),
(4, 'Scented Candle', 'Relaxing lavender candle', 15000, 30, '11.jpg'),
(4, 'Kitchen Utensil Set', '10-piece stainless steel set', 70000, 8, '12.jpg'),
(5, 'Camping Tent', '4-person waterproof tent', 200000, 5, '13.jpg'),
(5, 'Hiking Backpack', 'Durable outdoor backpack', 120000, 10, '14.jpg'),
(5, 'Portable Stove', 'Compact cooking stove', 90000, 7, '15.jpg');

-- ============================
-- CATEGORY ITEM LINKS (15 rows)
-- ============================
INSERT INTO "category_item" (category_id, product_id)
VALUES
(1, 1), (1, 2), (1, 3),
(2, 4), (2, 5), (2, 6),
(3, 7), (3, 8), (3, 9),
(4, 10), (4, 11), (4, 12),
(5, 13), (5, 14), (5, 15);

-- ============================
-- CART ITEMS (10 rows, buyers only)
-- ============================
INSERT INTO "cart_item" (buyer_id, product_id, quantity)
VALUES
(6, 4, 2),
(7, 2, 1),
(8, 1, 3),
(9, 13, 1),
(10, 10, 2),
(6, 5, 1),
(7, 7, 2),
(8, 11, 1),
(9, 8, 3),
(10, 3, 1);

-- ============================
-- ORDERS (10 rows)
-- ============================
INSERT INTO "order" (buyer_id, store_id, total_price, shipping_address, status)
VALUES
(6, 1, 40000, '123 Maple Street', 'waiting_approval'),
(7, 2, 85000, '456 Oak Avenue', 'approved'),
(8, 3, 25000, '789 Pine Road', 'on_delivery'),
(9, 4, 70000, '22 Elm Street', 'received'),
(10, 5, 200000, '90 Cedar Blvd', 'approved'),
(6, 1, 45000, '123 Maple Street', 'rejected'),
(7, 2, 90000, '456 Oak Avenue', 'approved'),
(8, 3, 40000, '789 Pine Road', 'on_delivery'),
(9, 4, 35000, '22 Elm Street', 'received'),
(10, 5, 120000, '90 Cedar Blvd', 'waiting_approval');

-- ============================
-- ORDER ITEMS (20 rows)
-- ============================
INSERT INTO "order_items" (order_id, product_id, quantity, price_at_order, subtotal)
VALUES
(1, 1, 2, 20000, 40000),
(2, 5, 1, 85000, 85000),
(3, 8, 1, 25000, 25000),
(4, 12, 1, 70000, 70000),
(5, 13, 1, 200000, 200000),
(6, 2, 1, 45000, 45000),
(7, 4, 2, 45000, 90000),
(8, 9, 1, 40000, 40000),
(9, 10, 1, 35000, 35000),
(10, 14, 1, 120000, 120000),
(2, 6, 1, 60000, 60000),
(3, 7, 2, 10000, 20000),
(4, 11, 1, 15000, 15000),
(5, 15, 2, 90000, 180000),
(6, 3, 1, 30000, 30000),
(7, 5, 1, 85000, 85000),
(8, 8, 1, 25000, 25000),
(9, 10, 2, 35000, 70000),
(10, 13, 1, 200000, 200000),
(1, 2, 1, 45000, 45000);