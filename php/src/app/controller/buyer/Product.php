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
            $limit = isset($_GET['limit']) ? (int) $_GET['limit'] : 8;
            $page  = isset($_GET['page']) ? (int) $_GET['page'] : 1;
            if ($page < 1) $page = 1;
            $offset = ($page - 1) * $limit;

            $baseQuery = '
                FROM product p
                JOIN category_item ct ON p.product_id = ct.product_id
                JOIN category c ON ct.category_id = c.category_id
                JOIN store st ON st.store_id = p.store_id
                WHERE 1=1 AND p.deleted_at IS NULL
            ';
            $params = [];

            $orderBy = ' ORDER BY p.product_id DESC';
            $selectCols = 'DISTINCT p.*, c.name AS category_name, st.store_name';

            # filter kategori
            if (!empty($category_param)) {
                $category_ids = array_filter(array_map('intval', explode(',', $category_param)));
                if (count($category_ids) > 0) {
                    $placeholders = [];
                    foreach ($category_ids as $i => $catId) {
                        $ph = ":cat$i";
                        $placeholders[] = $ph;
                        $params[$ph] = $catId;
                    }
                    $baseQuery .= " AND ct.category_id IN (" . implode(",", $placeholders) . ")";
                }
            }

            # filter harga
            if ($min_price !== null && $min_price !== '') {
                $baseQuery .= ' AND p.price >= :min_price';
                $params[':min_price'] = $min_price;
            }
            if ($max_price !== null && $max_price !== '') {
                $baseQuery .= ' AND p.price <= :max_price';
                $params[':max_price'] = $max_price;
            }

            # filter pencarian FTS
            if (!empty($search)) {
                $params[':search_query'] = $search;
                $baseQuery .= " AND (p.search_vector @@ websearch_to_tsquery('indonesian', :search_query) OR p.product_name ILIKE :like_query)";
                $params[':like_query'] = '%' . $search . '%';
                $selectCols = 'DISTINCT p.*, c.name AS category_name, st.store_name';
            }

            # hitung total data
            $countQuery = 'SELECT COUNT(DISTINCT p.product_id) AS total ' . $baseQuery;
            $countStmt = $pdo->prepare($countQuery);
            foreach ($params as $key => $value) {
                $countStmt->bindValue($key, $value, PDO::PARAM_STR);
            }
            $countStmt->execute();
            $total = (int)$countStmt->fetchColumn();
            $totalPages = ceil($total / $limit);

            # query data utama
            $query = '
                SELECT ' . $selectCols . '
                ' . $baseQuery . '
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
                'products' => $products,
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'totalPages' => $totalPages
            ]);
            break;


        case 'get':
            # get data from certain id
            $id = $_GET['id'] ?? null;
            if ($id) {
                $stmt = $pdo->prepare('
                    SELECT p.*, c.name AS category_name, st.store_id, st.store_name, st.store_logo_path, st.store_description
                    FROM product p
                    JOIN category_item ct ON p.product_id = ct.product_id
                    JOIN category c ON ct.category_id = c.category_id
                    JOIN store st ON st.store_id = p.store_id
                    WHERE p.product_id = :id
                ');
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->execute();
                $infos = $stmt->fetch(PDO::FETCH_ASSOC);
                echo json_encode([
                    'success' => true,
                    'message' => 'Retrieved Product Information',
                    'info' => $infos
                ]);
            } else {
                echo json_encode([
                    'success' => false,
                    'message' => 'No ID detected.'
                ]);
            }
            break;

        case 'add':
            break;
        
        case 'delete':
            break;

        default:
            echo json_encode(['error' => 'Invalid Action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database Error: ' . $e->getMessage()]);
}
?>