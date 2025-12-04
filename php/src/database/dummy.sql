INSERT INTO "user" (email, password, role, name, address, balance)
VALUES (
        'alice@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'SELLER',
        'Alice Carter',
        '123 Maple St',
        5000000
    ),
    (
        'bob@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'SELLER',
        'Bob Smith',
        '456 Oak Ave',
        8000000
    ),
    (
        'charlie@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'SELLER',
        'Charlie Johnson',
        '789 Pine Rd',
        10000000
    ),
    (
        'diana@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'SELLER',
        'Diana Rivera',
        '22 Elm St',
        7000000
    ),
    (
        'edward@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'SELLER',
        'Edward Lee',
        '90 Cedar Blvd',
        9000000
    ),
    (
        'fiona@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'BUYER',
        'Fiona Adams',
        '12 Birch Dr',
        3000000
    ),
    (
        'george@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'BUYER',
        'George Brown',
        '88 Oak St',
        2000000
    ),
    (
        'helen@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'BUYER',
        'Helen Stewart',
        '45 Willow Ave',
        4000000
    ),
    (
        'ian@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'BUYER',
        'Ian Torres',
        '77 Poplar Ct',
        2500000
    ),
    (
        'julia@example.com',
        '$2y$12$lUw9QRLz1EZqIssC54Md3uxR19rJRztD6Wzs5WCozNB8RZtwctonm',
        'BUYER',
        'Julia White',
        '99 Cypress Ln',
        3500000
    ),
    (
        'owen@gmail.com',
        '$2a$10$6RXU31wB1UQNdKE4CqHBLukp.hHjYeYOniKSIEdByjMRz9RqxwwV6',
        'ADMIN',
        'Owen',
        'Jl. Mawar No. 123, Jakarta',
        0
    );
INSERT INTO "store" (
        user_id,
        store_name,
        store_description,
        store_logo_path,
        balance
    )
VALUES (
        1,
        'Alice Boutique',
        'Handmade fashion and jewelry',
        '1.jpg',
        150000
    ),
    (
        2,
        'Bob Gadgets',
        'Modern electronics and accessories',
        '2.jpg',
        250000
    ),
    (
        3,
        'Charlie Books',
        'Books and stationery',
        '3.jpg',
        180000
    ),
    (
        4,
        'Diana Home',
        'Home decor and kitchenware',
        '4.jpg',
        220000
    ),
    (
        5,
        'Edward Outdoors',
        'Camping and outdoor gear',
        '5.jpg',
        270000
    );
INSERT INTO "category" (name)
VALUES ('Fashion'),
    ('Electronics'),
    ('Books'),
    ('Home & Living'),
    ('Sports'),
    ('Beauty'),
    ('Toys'),
    ('Food & Drinks');
INSERT INTO "product" (
        store_id,
        product_name,
        description,
        price,
        stock,
        main_image_path
    )
VALUES (
        1,
        'Cotton T-Shirt',
        'Soft cotton shirt for daily wear',
        20000,
        50,
        '1.jpg'
    ),
    (
        1,
        'Summer Dress',
        'Floral dress for warm days',
        45000,
        20,
        '2.jpg'
    ),
    (
        1,
        'Handmade Necklace',
        'Unique artisan necklace',
        30000,
        15,
        '3.jpg'
    ),
    (
        2,
        'Wireless Mouse',
        'Ergonomic wireless mouse',
        25000,
        40,
        '4.jpg'
    ),
    (
        2,
        'Mechanical Keyboard',
        'RGB keyboard with tactile keys',
        85000,
        25,
        '5.jpg'
    ),
    (
        2,
        'Bluetooth Speaker',
        'Portable mini speaker',
        60000,
        30,
        '6.jpg'
    ),
    (
        3,
        'Notebook Set',
        '3-pack of stylish notebooks',
        10000,
        60,
        '7.jpg'
    ),
    (
        3,
        'Fountain Pen',
        'Luxury ink pen',
        25000,
        20,
        '8.jpg'
    ),
    (
        3,
        'Fiction Novel',
        'Best-selling storybook',
        40000,
        15,
        '9.jpg'
    ),
    (
        4,
        'Ceramic Vase',
        'Decorative home vase',
        35000,
        10,
        '10.jpg'
    ),
    (
        4,
        'Scented Candle',
        'Relaxing lavender candle',
        15000,
        30,
        '11.jpg'
    ),
    (
        4,
        'Kitchen Utensil Set',
        '10-piece stainless steel set',
        70000,
        8,
        '12.jpg'
    ),
    (
        5,
        'Camping Tent',
        '4-person waterproof tent',
        200000,
        5,
        '13.jpg'
    ),
    (
        5,
        'Hiking Backpack',
        'Durable outdoor backpack',
        120000,
        10,
        '14.jpg'
    ),
    (
        5,
        'Portable Stove',
        'Compact cooking stove',
        90000,
        7,
        '15.jpg'
    );
INSERT INTO "category_item" (category_id, product_id)
VALUES (1, 1),
    (1, 2),
    (1, 3),
    (2, 4),
    (2, 5),
    (2, 6),
    (3, 7),
    (3, 8),
    (3, 9),
    (4, 10),
    (4, 11),
    (4, 12),
    (5, 13),
    (5, 14),
    (5, 15);
INSERT INTO "product" (
        store_id,
        product_name,
        description,
        price,
        stock,
        main_image_path
    )
SELECT ((value - 1) % 5) + 1 as store_id,
    'Product #' || value || ' ' || CASE
        (value % 22)
        WHEN 0 THEN 'Premium Backpack'
        WHEN 1 THEN 'Elegant Watch'
        WHEN 2 THEN 'Durable Shoe'
        WHEN 3 THEN 'Wireless Headphone'
        WHEN 4 THEN 'Portable Speaker'
        WHEN 5 THEN 'Professional Keyboard'
        WHEN 6 THEN 'Luxury Laptop Bag'
        WHEN 7 THEN 'Classic Jeans'
        WHEN 8 THEN 'Modern Jacket'
        WHEN 9 THEN 'Waterproof Phone Case'
        WHEN 10 THEN 'Smart Watch Band'
        WHEN 11 THEN 'Ergonomic Mouse Pad'
        WHEN 12 THEN 'Lightweight Scarf'
        WHEN 13 THEN 'Designer Hat'
        WHEN 14 THEN 'Vintage Clock'
        WHEN 15 THEN 'Eco-Friendly Water Bottle'
        WHEN 16 THEN 'Premium Coffee Mug'
        WHEN 17 THEN 'Luxury Pillow'
        WHEN 18 THEN 'Durable Tent'
        WHEN 19 THEN 'Professional Camera Bag'
        WHEN 20 THEN 'Portable Power Bank'
        ELSE 'Product'
    END as product_name,
    'High quality and durable product #' || value as description,
    (RANDOM() * 495 + 5)::int * 1000 as price,
    (RANDOM() * 195 + 5)::int as stock,
    ((value - 1) % 15) + 1 || '.jpg' as main_image_path
FROM generate_series(1, 10000) as value;
INSERT INTO "category_item" (category_id, product_id)
SELECT ((rn - 1) % 8) + 1 as category_id,
    product_id
FROM (
        SELECT product_id,
            ROW_NUMBER() OVER (
                PARTITION BY product_id
                ORDER BY random()
            ) as rn
        FROM (
                SELECT p.product_id,
                    ceiling(RANDOM() * 3)::int as num_categories
                FROM "product" p
                WHERE p.product_id > 15
            ) AS prod_count
            CROSS JOIN generate_series(1, prod_count.num_categories) as cat_num
    ) AS category_assignment;