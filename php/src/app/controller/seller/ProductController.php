<?php
session_start();
require_once __DIR__ . '/../middleware/authMiddleware.php';
require_once __DIR__ . '/../model/database.php';

header('Content-Type: application/json');

class ProductController {
    private $db;
    private $pdo;

    public function __construct() {
        $this->db = new Database();
        $this->pdo = $this->db->connect();
    }

    private function getStoreId() {
        $userId = $_SESSION['user_id'];
        $stmt = $this->pdo->prepare('SELECT store_id FROM "store" WHERE user_id = ?');
        $stmt->execute([$userId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ? $result['store_id'] : null;
    }

    public function getProducts() {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = in_array((int)($_GET['limit'] ?? 8), [4, 8, 12, 20]) ? (int)$_GET['limit'] : 8;
        $search = trim($_GET['search'] ?? '');
        $category = trim($_GET['category'] ?? '');
        $sortBy = $_GET['sort'] ?? 'name';
        $sortOrder = $_GET['order'] ?? 'asc';

        $offset = ($page - 1) * $limit;

        $whereConditions = ['p.store_id = ?', 'p.deleted_at IS NULL'];
        $params = [$storeId];

        if (!empty($search)) {
            $whereConditions[] = 'p.name ILIKE ?';
            $params[] = '%' . $search . '%';
        }

        if (!empty($category)) {
            $whereConditions[] = 'EXISTS (SELECT 1 FROM category_item ci JOIN category c ON ci.category_id = c.category_id WHERE ci.product_id = p.product_id AND c.name = ?)';
            $params[] = $category;
        }

        $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);
        $allowedSorts = ['name', 'price', 'quantity'];
        $sortBy = in_array($sortBy, $allowedSorts) ? $sortBy : 'name';
        $sortOrder = strtoupper($sortOrder) === 'DESC' ? 'DESC' : 'ASC';

        $countSql = "SELECT COUNT(*) FROM product p $whereClause";
        $countStmt = $this->pdo->prepare($countSql);
        $countStmt->execute($params);
        $totalItems = $countStmt->fetchColumn();

        $sql = "
            SELECT p.*, 
                   COALESCE(
                       (SELECT string_agg(c.name, ', ') 
                        FROM category_item ci 
                        JOIN category c ON ci.category_id = c.category_id 
                        WHERE ci.product_id = p.product_id), 
                       'Uncategorized'
                   ) as categories
            FROM product p 
            $whereClause
            ORDER BY p.$sortBy $sortOrder
            LIMIT ? OFFSET ?
        ";

        $params[] = $limit;
        $params[] = $offset;

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'data' => $products,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_items' => (int)$totalItems,
                'total_pages' => ceil($totalItems / $limit)
            ]
        ]);
    }

    public function getProduct($productId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $stmt = $this->pdo->prepare('
            SELECT p.*, 
                   array_agg(c.category_id) as category_ids,
                   array_agg(c.name) as category_names
            FROM product p 
            LEFT JOIN category_item ci ON p.product_id = ci.product_id
            LEFT JOIN category c ON ci.category_id = c.category_id
            WHERE p.product_id = ? AND p.store_id = ? AND p.deleted_at IS NULL
            GROUP BY p.product_id
        ');
        $stmt->execute([$productId, $storeId]);
        
        $product = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$product) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Product not found']);
            return;
        }

        echo json_encode([
            'success' => true,
            'data' => $product
        ]);
    }

    public function createProduct() {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $name = trim($_POST['name'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $price = (int)($_POST['price'] ?? 0);
        $quantity = (int)($_POST['quantity'] ?? 0);
        $categoryIds = $_POST['category_ids'] ?? [];

        // Validation
        if (empty($name) || strlen($name) > 200) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Product name is required and must not exceed 200 characters']);
            return;
        }

        if (empty($description) || strlen($description) > 1000) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Product description is required and must not exceed 1000 characters']);
            return;
        }

        if ($price < 1000) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Price must be at least 1000']);
            return;
        }

        if ($quantity < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Quantity cannot be negative']);
            return;
        }

        try {
            $this->pdo->beginTransaction();

            $stmt = $this->pdo->prepare('
                INSERT INTO product (store_id, name, description, price, quantity, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, NOW(), NOW())
                RETURNING product_id
            ');
            
            $stmt->execute([$storeId, $name, $description, $price, $quantity]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$result) {
                throw new Exception('Failed to create product');
            }

            $productId = $result['product_id'];

            if (!empty($categoryIds)) {
                foreach ($categoryIds as $categoryId) {
                    $stmt = $this->pdo->prepare('INSERT INTO category_item (category_id, product_id) VALUES (?, ?)');
                    $stmt->execute([$categoryId, $productId]);
                }
            }

            $this->pdo->commit();

            echo json_encode([
                'success' => true,
                'message' => 'Product created successfully',
                'data' => ['product_id' => $productId]
            ]);

        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function updateProduct($productId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $stmt = $this->pdo->prepare('SELECT product_id FROM product WHERE product_id = ? AND store_id = ? AND deleted_at IS NULL');
        $stmt->execute([$productId, $storeId]);
        if (!$stmt->fetch()) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Product not found']);
            return;
        }

        $name = trim($_POST['name'] ?? '');
        $description = trim($_POST['description'] ?? '');
        $price = (int)($_POST['price'] ?? 0);
        $quantity = (int)($_POST['quantity'] ?? 0);
        $categoryIds = $_POST['category_ids'] ?? [];

        if (empty($name) || strlen($name) > 200) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Product name is required and must not exceed 200 characters']);
            return;
        }

        if (empty($description) || strlen($description) > 1000) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Product description is required and must not exceed 1000 characters']);
            return;
        }

        if ($price < 1000) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Price must be at least 1000']);
            return;
        }

        if ($quantity < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Quantity cannot be negative']);
            return;
        }

        try {
            $this->pdo->beginTransaction();

            $stmt = $this->pdo->prepare('
                UPDATE product 
                SET name = ?, description = ?, price = ?, quantity = ?, updated_at = NOW()
                WHERE product_id = ? AND store_id = ?
            ');
            
            $stmt->execute([$name, $description, $price, $quantity, $productId, $storeId]);

            $stmt = $this->pdo->prepare('DELETE FROM category_item WHERE product_id = ?');
            $stmt->execute([$productId]);

            if (!empty($categoryIds)) {
                foreach ($categoryIds as $categoryId) {
                    $stmt = $this->pdo->prepare('INSERT INTO category_item (category_id, product_id) VALUES (?, ?)');
                    $stmt->execute([$categoryId, $productId]);
                }
            }

            $this->pdo->commit();

            echo json_encode([
                'success' => true,
                'message' => 'Product updated successfully'
            ]);

        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function deleteProduct($productId) {
        AuthMiddleware::checkSeller();
        
        $storeId = $this->getStoreId();
        if (!$storeId) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Store not found']);
            return;
        }

        $stmt = $this->pdo->prepare('
            UPDATE product 
            SET deleted_at = NOW(), updated_at = NOW() 
            WHERE product_id = ? AND store_id = ? AND deleted_at IS NULL
        ');
        
        $stmt->execute([$productId, $storeId]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Product deleted successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Product not found']);
        }
    }

    public function getCategories() {
        $stmt = $this->pdo->prepare('SELECT * FROM category ORDER BY name');
        $stmt->execute();
        $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'data' => $categories
        ]);
    }
}

// Route handling
$method = $_SERVER['REQUEST_METHOD'];
$pathInfo = $_SERVER['PATH_INFO'] ?? '';
$segments = array_filter(explode('/', $pathInfo));

$controller = new ProductController();

switch ($method) {
    case 'GET':
        if (end($segments) === 'categories') {
            $controller->getCategories();
        } elseif (!empty($segments) && is_numeric(end($segments))) {
            $controller->getProduct(end($segments));
        } else {
            $controller->getProducts();
        }
        break;
    case 'POST':
        $controller->createProduct();
        break;
    case 'PUT':
        parse_str(file_get_contents("php://input"), $_POST);
        if (!empty($segments) && is_numeric(end($segments))) {
            $controller->updateProduct(end($segments));
        } else {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Product ID required']);
        }
        break;
    case 'DELETE':
        if (!empty($segments) && is_numeric(end($segments))) {
            $controller->deleteProduct(end($segments));
        } else {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Product ID required']);
        }
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
}
?>