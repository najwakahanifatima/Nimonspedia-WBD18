<?php
require_once __DIR__ . '/../../middleware/authMiddleware.php';
require_once __DIR__ . '/../../model/Database.php';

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
        try {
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
            $status = trim($_GET['status'] ?? '');
            $stockEmpty = ($_GET['stock_empty'] ?? '') === '1';
            $sort = $_GET['sort'] ?? 'updated_desc';
        
            $offset = ($page - 1) * $limit;
    
            $whereConditions = ['p.store_id = ?'];
            $params = [$storeId];
        
            // Filter by status
            if (!empty($status)) {
                if ($status === 'deleted') {
                    $whereConditions[] = 'p.deleted_at IS NOT NULL';
                } else if ($status === 'active') {
                    $whereConditions[] = 'p.deleted_at IS NULL';
                }
            } else {
                $whereConditions[] = 'p.deleted_at IS NULL';
            }
        
            if (!empty($search)) {
                $whereConditions[] = 'p.product_name ILIKE ?';
                $params[] = '%' . $search . '%';
            }
            
            if (!empty($category)) {
                $categories = array_map('trim', explode(',', $category));
                $categoryPlaceholders = [];
                
                foreach ($categories as $cat) {
                    $categoryPlaceholders[] = '?';
                    $params[] = $cat;
                }
                
                $whereConditions[] = 'EXISTS (
                    SELECT 1 FROM category_item ci 
                    JOIN category c ON ci.category_id = c.category_id 
                    WHERE ci.product_id = p.product_id 
                    AND c.name IN (' . implode(',', $categoryPlaceholders) . ')
                )';
            }
        
            if ($stockEmpty) {
                $whereConditions[] = 'p.stock = 0';
            }
        
            $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);

            // Handle sorting
            $orderBy = 'p.updated_at DESC';
            switch ($sort) {
                case 'updated_asc':
                    $orderBy = 'p.updated_at ASC';
                    break;
                case 'name_asc':
                    $orderBy = 'p.product_name ASC';
                    break;
                case 'name_desc':
                    $orderBy = 'p.product_name DESC';
                    break;
                case 'stock_asc':
                    $orderBy = 'p.stock ASC';
                    break;
                case 'stock_desc':
                    $orderBy = 'p.stock DESC';
                    break;
            }
        
            // Count total items
            $countSql = "SELECT COUNT(*) FROM product p $whereClause";
            $countStmt = $this->pdo->prepare($countSql);
            $countStmt->execute($params);
            $totalItems = $countStmt->fetchColumn();
        
            // Get products with auction info
            $sql = "
                SELECT 
                    p.product_id,
                    p.product_name,
                    p.description,
                    p.price,
                    p.stock,
                    p.main_image_path,
                    p.created_at,
                    COALESCE(
                        (SELECT STRING_AGG(c.name, ', ')
                        FROM category_item ci
                        JOIN category c ON ci.category_id = c.category_id
                        WHERE ci.product_id = p.product_id
                        GROUP BY ci.product_id),
                        'Uncategorized'
                    ) as categories,
                    a.status as auction_status,
                    a.auction_id
                FROM product p
                LEFT JOIN auctions a ON p.product_id = a.product_id 
                    AND a.status IN ('scheduled', 'active')
                $whereClause
                ORDER BY $orderBy
                LIMIT ? OFFSET ?
            ";
        
            $queryParams = array_merge($params, [$limit, $offset]);
        
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute($queryParams);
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
            
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Database error: ' . $e->getMessage()
            ]);
        }
    }

    public function getProduct($productId) {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }
        
            $stmt = $this->pdo->prepare('
                SELECT 
                    p.product_id,
                    p.product_name,
                    p.description,
                    p.price,
                    p.stock,
                    p.main_image_path,
                    p.created_at,
                    a.auction_id,
                    a.status as auction_status,
                    COALESCE(
                        (SELECT STRING_AGG(c.name, \', \')
                        FROM category_item ci
                        JOIN category c ON ci.category_id = c.category_id
                        WHERE ci.product_id = p.product_id
                        GROUP BY ci.product_id),
                        \'Uncategorized\'
                    ) as categories
                FROM product p
                LEFT JOIN auctions a ON p.product_id = a.product_id 
                    AND a.status IN (\'scheduled\', \'active\')
                WHERE p.product_id = :product_id 
                AND p.store_id = :store_id 
                AND p.deleted_at IS NULL
            ');
            $stmt->execute([$productId, $storeId]);
            
            $product = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$product) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Product not found']);
                return;
            }

            $stmt = $this->pdo->prepare('
                SELECT c.category_id, c.name 
                FROM category_item ci 
                JOIN category c ON ci.category_id = c.category_id 
                WHERE ci.product_id = ?
                ORDER BY c.name
            ');
            $stmt->execute([$productId]);
            $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $product['category_ids'] = array_column($categories, 'category_id');
            $product['category_names'] = array_column($categories, 'name');
            $product['categories'] = implode(', ', $product['category_names']); // for display
            $auctionStmt = $this->pdo->prepare('
                SELECT auction_id 
                FROM auctions 
                WHERE product_id = ? AND status IN (\'scheduled\', \'active\')
                LIMIT 1
            ');
            $auctionStmt->execute([$productId]);
            $auctionRow = $auctionStmt->fetch(PDO::FETCH_ASSOC);
            $product['auction_id'] = $auctionRow ? $auctionRow['auction_id'] : null;
        
            echo json_encode([
                'success' => true,
                'data' => $product
            ]);
            
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Error: ' . $e->getMessage()
            ]);
        }
    }

    public function getCategories() {
        try {
            AuthMiddleware::checkSeller();
            
            $stmt = $this->pdo->prepare('SELECT category_id, name FROM category ORDER BY name');
            $stmt->execute();
            $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $categories
            ]);
            
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Error: ' . $e->getMessage()
            ]);
        }
    }

    public function getProductCounts() {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }

            // Count all products
            $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM product WHERE store_id = ?');
            $stmt->execute([$storeId]);
            $allCount = $stmt->fetchColumn();

            // Count active products
            $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM product WHERE store_id = ? AND deleted_at IS NULL');
            $stmt->execute([$storeId]);
            $activeCount = $stmt->fetchColumn();

            // Count deleted products
            $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM product WHERE store_id = ? AND deleted_at IS NOT NULL');
            $stmt->execute([$storeId]);
            $deletedCount = $stmt->fetchColumn();

            echo json_encode([
                'success' => true,
                'data' => [
                    'all' => (int)$allCount,
                    'active' => (int)$activeCount,
                    'deleted' => (int)$deletedCount
                ]
            ]);
            
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Error: ' . $e->getMessage()
            ]);
        }
    }

    public function createProduct() {
        try {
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
            $stock = (int)($_POST['stock'] ?? 0);
            
            $categoryIds = $_POST['category_ids'] ?? [];
            if (!is_array($categoryIds)) {
                // Jika single value, convert ke array
                $categoryIds = [$categoryIds];
            }
            // Filter out empty values
            $categoryIds = array_filter($categoryIds, function($id) {
                return !empty($id) && is_numeric($id);
            });
        
            // Validation
            if (empty($name) || strlen($name) > 200) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Product name is required and must not exceed 200 characters']);
                return;
            }
        
            if (empty($description) || strlen($description) > 2000) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Product description is required and must not exceed 2000 characters']);
                return;
            }
        
            if ($price < 1000) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Price must be at least 1000']);
                return;
            }
        
            if ($stock < 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Stock cannot be negative']);
                return;
            }

            if (empty($categoryIds)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'At least one category must be selected']);
                return;
            }
        
            $imagePath = null;
            if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
                $imagePath = $this->handleImageUpload($_FILES['photo']);
                if (!$imagePath) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => 'Image upload failed']);
                    return;
                }
            }
        
            $this->pdo->beginTransaction();
        
            $stmt = $this->pdo->prepare('
                INSERT INTO product (store_id, product_name, description, price, stock, main_image_path, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
                RETURNING product_id
            ');
            
            $stmt->execute([$storeId, $name, $description, $price, $stock, $imagePath]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$result) {
                throw new Exception('Failed to create product');
            }
        
            $productId = $result['product_id'];

            if (!empty($categoryIds)) {
                $categoryStmt = $this->pdo->prepare('INSERT INTO category_item (category_id, product_id) VALUES (?, ?)');
                foreach ($categoryIds as $categoryId) {
                    $categoryStmt->execute([$categoryId, $productId]);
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
            // Delete uploaded image if database operation failed
            if ($imagePath && file_exists(__DIR__ . '/../../..' . $imagePath)) {
                unlink(__DIR__ . '/../../..' . $imagePath);
            }
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function updateProduct($productId) {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }
        
            // Check if product exists
            $stmt = $this->pdo->prepare('
                SELECT product_id, main_image_path 
                FROM product 
                WHERE product_id = ? AND store_id = ? AND deleted_at IS NULL
            ');
            $stmt->execute([$productId, $storeId]);
            $existingProduct = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$existingProduct) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Product not found']);
                return;
            }
        
            $name = trim($_POST['name'] ?? '');
            $description = trim($_POST['description'] ?? '');
            $price = (int)($_POST['price'] ?? 0);
            $stock = (int)($_POST['stock'] ?? 0);

            $categoryIds = $_POST['category_ids'] ?? [];
            if (!is_array($categoryIds)) {
                $categoryIds = [$categoryIds];
            }
            $categoryIds = array_filter($categoryIds, function($id) {
                return !empty($id) && is_numeric($id);
            });
        
            // Validation
            if (empty($name) || strlen($name) > 200) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Product name is required and must not exceed 200 characters']);
                return;
            }
        
            if (empty($description) || strlen($description) > 2000) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Product description is required and must not exceed 2000 characters']);
                return;
            }
        
            if ($price < 1000) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Price must be at least 1000']);
                return;
            }
        
            if ($stock < 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Stock cannot be negative']);
                return;
            }

            if (empty($categoryIds)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'At least one category must be selected']);
                return;
            }
        
            $newImagePath = null;
            $oldImagePath = $existingProduct['main_image_path'];
            
            if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
                $newImagePath = $this->handleImageUpload($_FILES['photo']);
                if (!$newImagePath) {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => 'Image upload failed']);
                    return;
                }
            }
        
            $this->pdo->beginTransaction();
        
            // Update product data
            if ($newImagePath) {
                $stmt = $this->pdo->prepare('
                    UPDATE product 
                    SET product_name = ?, description = ?, price = ?, stock = ?, main_image_path = ?, updated_at = NOW()
                    WHERE product_id = ? AND store_id = ?
                ');
                $stmt->execute([$name, $description, $price, $stock, $newImagePath, $productId, $storeId]);
            } else {
                $stmt = $this->pdo->prepare('
                    UPDATE product 
                    SET product_name = ?, description = ?, price = ?, stock = ?, updated_at = NOW()
                    WHERE product_id = ? AND store_id = ?
                ');
                $stmt->execute([$name, $description, $price, $stock, $productId, $storeId]);
            }
        
            $stmt = $this->pdo->prepare('DELETE FROM category_item WHERE product_id = ?');
            $stmt->execute([$productId]);
        
            if (!empty($categoryIds)) {
                $categoryStmt = $this->pdo->prepare('INSERT INTO category_item (category_id, product_id) VALUES (?, ?)');
                foreach ($categoryIds as $categoryId) {
                    $categoryStmt->execute([$categoryId, $productId]);
                }
            }
        
            $this->pdo->commit();
        
            if ($newImagePath && !empty($oldImagePath)) {
                $this->deleteImageFile($oldImagePath);
            }
        
            echo json_encode([
                'success' => true,
                'message' => 'Product updated successfully'
            ]);
        
        } catch (Exception $e) {
            $this->pdo->rollBack();
            
            if ($newImagePath) {
                $this->deleteImageFile($newImagePath);
            }
            
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function deleteProduct($productId) {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }
        
            $this->pdo->beginTransaction();
        
            $stmt = $this->pdo->prepare('
                SELECT product_id, main_image_path 
                FROM product 
                WHERE product_id = ? AND store_id = ? AND deleted_at IS NULL
            ');
            $stmt->execute([$productId, $storeId]);
            $product = $stmt->fetch(PDO::FETCH_ASSOC);
        
            if (!$product) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Product not found']);
                return;
            }
        
            // Soft delete product
            $stmt = $this->pdo->prepare('
                UPDATE product 
                SET deleted_at = NOW(), updated_at = NOW() 
                WHERE product_id = ? AND store_id = ?
            ');
            $stmt->execute([$productId, $storeId]);
        
            if ($stmt->rowCount() > 0) {
                $this->pdo->commit();
                
                $this->deleteImageFile($product['main_image_path']);
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Product and associated image deleted successfully'
                ]);
            } else {
                $this->pdo->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Product not found']);
            }
        
        } catch (Exception $e) {
            $this->pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
        }
    }

    private function deleteImageFile($imagePath) {
        if (empty($imagePath)) {
            return true; 
        }
    
        $fullPath = __DIR__ . '/../../..' . $imagePath;
        
        if (file_exists($fullPath)) {
            if (unlink($fullPath)) {
                error_log("Successfully deleted image: " . $fullPath);
                return true;
            } else {
                error_log("Failed to delete image: " . $fullPath);
                return false;
            }
        }
        
        error_log("Image file not found: " . $fullPath);
        return true; 
    }

    private function handleImageUpload($file) {
        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        $maxSize = 2 * 1024 * 1024; // 2MB
    
        if (!in_array($file['type'], $allowedTypes)) {
            return false;
        }
    
        if ($file['size'] > $maxSize) {
            return false;
        }
    
        $uploadDir = __DIR__ . '/../../../public/uploads/products/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
    
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];
        if (!in_array(strtolower($extension), $allowedExtensions)) {
            return false;
        }
        
        $filename = uniqid('product_') . '.' . $extension;
        $filepath = $uploadDir . $filename;
    
        if (move_uploaded_file($file['tmp_name'], $filepath)) {
            return '/public/uploads/products/' . $filename;
        }
    
        return false;
    }
}

// Route Handling
try {
    $method = $_SERVER['REQUEST_METHOD'];
    $pathInfo = $_SERVER['PATH_INFO'] ?? '';
    $segments = array_filter(explode('/', $pathInfo));

    $controller = new ProductController();

    switch ($method) {
        case 'GET':
            if (end($segments) === 'categories') {
                $controller->getCategories();
            } elseif (end($segments) === 'counts') {
                $controller->getProductCounts();
            } elseif (!empty($segments) && is_numeric(end($segments))) {
                $controller->getProduct(end($segments));
            } else {
                $controller->getProducts();
            }
            break;
        case 'POST':
            if (isset($_POST['_method']) && $_POST['_method'] === 'PUT') {
                if (!empty($segments) && is_numeric(end($segments))) {
                    $controller->updateProduct(end($segments));
                } else {
                    http_response_code(400);
                    echo json_encode(['success' => false, 'message' => 'Product ID required']);
                }
            } else {
                $controller->createProduct();
            }
            break;
        case 'PUT':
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
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Fatal error: ' . $e->getMessage()
    ]);
}
?>