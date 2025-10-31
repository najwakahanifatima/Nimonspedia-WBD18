<?php
require_once __DIR__ . '/../../model/database.php';

header('Content-Type: application/json; charset=utf-8');
$action = $_GET['action'] ?? '';

try {
    $db = new Database();
    $pdo = $db->connect();
    
    switch ($action) {
        case 'list':
            $category_param = $_GET['category'] ?? null;
            $min_price = $_GET['minPrice'] ?? null;
            $max_price = $_GET['maxPrice'] ?? null;
            $search = trim($_GET['search'] ?? "");
            $limit = isset($_GET['limit']) ? (int) $_GET['limit'] : 12;
            $page = isset($_GET['page']) ? (int) $_GET['page'] : 1;
            if ($page < 1) $page = 1;
            $offset = ($page - 1) * $limit;

            // ✅ BASE QUERY - FIX untuk MULTIPLE CATEGORIES
            $baseQuery = '
                FROM product p
                JOIN store st ON st.store_id = p.store_id
                WHERE p.deleted_at IS NULL
            ';
            $params = [];

            $orderBy = ' ORDER BY p.created_at DESC';
            $selectCols = 'DISTINCT p.product_id, p.product_name, p.description, p.price, p.stock, p.main_image_path, p.created_at, p.updated_at, st.store_name, st.store_description';

            // ✅ FILTER KATEGORI - FIX untuk MULTIPLE CATEGORIES
            if (!empty($category_param) && $category_param !== '0') {
                $category_ids = array_filter(array_map('intval', explode(',', $category_param)));
                if (count($category_ids) > 0) {
                    $placeholders = [];
                    foreach ($category_ids as $i => $catId) {
                        $ph = ":cat$i";
                        $placeholders[] = $ph;
                        $params[$ph] = $catId;
                    }
                    $baseQuery .= " AND EXISTS (
                        SELECT 1 FROM category_item ci 
                        WHERE ci.product_id = p.product_id 
                        AND ci.category_id IN (" . implode(",", $placeholders) . ")
                    )";
                }
            }

            // Filter harga
            if ($min_price !== null && $min_price !== '') {
                $baseQuery .= ' AND p.price >= :min_price';
                $params[':min_price'] = $min_price;
            }
            if ($max_price !== null && $max_price !== '') {
                $baseQuery .= ' AND p.price <= :max_price';
                $params[':max_price'] = $max_price;
            }

            // Filter pencarian
            if (!empty($search)) {
                $params[':search_query'] = $search;
                $baseQuery .= " AND (p.search_vector @@ websearch_to_tsquery('indonesian', :search_query) OR p.product_name ILIKE :like_query)";
                $params[':like_query'] = '%' . $search . '%';
            }

            // ✅ COUNT QUERY - FIX DUPLICATE COUNT
            $countQuery = 'SELECT COUNT(DISTINCT p.product_id) AS total ' . $baseQuery;
            $countStmt = $pdo->prepare($countQuery);
            foreach ($params as $key => $value) {
                $countStmt->bindValue($key, $value, PDO::PARAM_STR);
            }
            $countStmt->execute();
            $total = (int)$countStmt->fetchColumn();
            $totalPages = ceil($total / $limit);

            // ✅ MAIN QUERY - PREVENT DUPLICATE PRODUCTS dengan subquery untuk categories
            $query = '
                SELECT ' . $selectCols . ',
                       COALESCE(
                           (SELECT string_agg(c.name, \', \') 
                            FROM category_item ci 
                            JOIN category c ON ci.category_id = c.category_id 
                            WHERE ci.product_id = p.product_id), 
                           \'Uncategorized\'
                       ) as category_name
                ' . $baseQuery . '
                GROUP BY p.product_id, p.product_name, p.description, p.price, p.stock, 
                         p.main_image_path, p.created_at, p.updated_at, st.store_name, st.store_description
                ' . $orderBy . '
                LIMIT :limit OFFSET :offset
            ';

            $stmt = $pdo->prepare($query);
            foreach ($params as $key => $value) {
                $stmt->bindValue($key, $value, PDO::PARAM_STR);
            }
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                'success' => true,
                'message' => 'Retrieved filtered products',
                'data' => $products, // ✅ GANTI 'products' ke 'data' untuk konsistensi
                'pagination' => [ // ✅ STRUKTUR PAGINATION YANG KONSISTEN
                    'current_page' => $page,
                    'per_page' => $limit,
                    'total_items' => $total,
                    'total_pages' => $totalPages
                ]
            ]);
            break;

        case 'get':
            // ✅ GET SINGLE PRODUCT - FIX untuk MULTIPLE CATEGORIES
            $id = $_GET['id'] ?? null;
            if ($id) {
                $stmt = $pdo->prepare('
                    SELECT p.*, 
                           st.store_id, 
                           st.store_name, 
                           st.store_logo_path, 
                           st.store_description,
                           COALESCE(
                               (SELECT string_agg(c.name, \', \') 
                                FROM category_item ci 
                                JOIN category c ON ci.category_id = c.category_id 
                                WHERE ci.product_id = p.product_id), 
                               \'Uncategorized\'
                           ) as category_name
                    FROM product p
                    JOIN store st ON st.store_id = p.store_id
                    WHERE p.product_id = :id AND p.deleted_at IS NULL
                ');
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->execute();
                $product = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($product) {
                    echo json_encode([
                        'success' => true,
                        'message' => 'Retrieved Product Information',
                        'data' => $product // ✅ GANTI 'info' ke 'data' untuk konsistensi
                    ]);
                } else {
                    http_response_code(404);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Product not found'
                    ]);
                }
            } else {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Product ID is required'
                ]);
            }
            break;

        // ✅ TAMBAH ENDPOINT CATEGORIES
        case 'categories':
            $stmt = $pdo->prepare('SELECT category_id, name FROM category ORDER BY name');
            $stmt->execute();
            $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $categories
            ]);
            break;

        case 'add':
            // Reserved for future use
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            break;
        
        case 'delete':
            // Reserved for future use
            http_response_code(405);
            echo json_encode(['success' => false, 'message' => 'Method not allowed']);
            break;

        default:
            http_response_code(400);
            echo json_encode([
                'success' => false, 
                'message' => 'Invalid action. Available actions: list, get, categories'
            ]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false, 
        'message' => 'Database Error: ' . $e->getMessage()
    ]);
}
?>