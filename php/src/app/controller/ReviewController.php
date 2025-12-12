<?php
require_once __DIR__ . '/../model/Database.php';
require_once __DIR__ . '/../middleware/authMiddleware.php';

class ReviewController {
    private $pdo;

    public function __construct() {
        $db = new Database();
        $this->pdo = $db->connect();
    }

    // [POST] Create Review (Buyer)
    public function create() {
        AuthMiddleware::check(); // Pastikan login
        $userId = $_SESSION['user_id'];
        
        // Handle input form-data
        $orderId = $_POST['order_id'] ?? null;
        $productId = $_POST['product_id'] ?? null;
        $rating = (int)($_POST['rating'] ?? 0);
        $comment = trim($_POST['comment'] ?? '');

        // 1. Validasi Dasar
        if (!$orderId || !$productId || $rating < 1 || $rating > 5) {
            $this->jsonResponse(400, false, 'Invalid input data');
        }
        if (strlen($comment) > 500) {
            $this->jsonResponse(400, false, 'Comment exceeds 500 characters');
        }

        try {
            $this->pdo->beginTransaction();

            // 2. Validasi Hak Akses & Status Order
            $stmt = $this->pdo->prepare("
                SELECT o.status 
                FROM \"order\" o
                JOIN \"order_items\" oi ON o.order_id = oi.order_id
                WHERE o.order_id = :order_id 
                AND o.buyer_id = :user_id 
                AND oi.product_id = :product_id
            ");
            $stmt->execute(['order_id' => $orderId, 'user_id' => $userId, 'product_id' => $productId]);
            $order = $stmt->fetch();

            if (!$order) {
                throw new Exception('Order not found or unauthorized');
            }
            if ($order['status'] !== 'received') {
                throw new Exception('You can only review received orders');
            }

            // 3. Insert Review
            $insertStmt = $this->pdo->prepare("
                INSERT INTO reviews (product_id, user_id, order_id, rating, comment)
                VALUES (:pid, :uid, :oid, :rating, :comment)
                RETURNING review_id
            ");
            $insertStmt->execute([
                'pid' => $productId,
                'uid' => $userId,
                'oid' => $orderId,
                'rating' => $rating,
                'comment' => $comment
            ]);
            $reviewId = $insertStmt->fetchColumn();

            // 4. Handle Image Uploads (Optional, Max 3)
            if (!empty($_FILES['images']['name'][0])) {
                $files = $_FILES['images'];
                $count = count($files['name']);
                
                if ($count > 3) throw new Exception('Maximum 3 images allowed');

                $uploadDir = __DIR__ . '/../../public/uploads/reviews/';
                if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);

                $sqlImg = "INSERT INTO review_images (review_id, image_path) VALUES (:rid, :path)";
                $stmtImg = $this->pdo->prepare($sqlImg);

                for ($i = 0; $i < $count; $i++) {
                    if ($files['error'][$i] === UPLOAD_ERR_OK) {
                        $ext = pathinfo($files['name'][$i], PATHINFO_EXTENSION);
                        $filename = "rev_{$reviewId}_{$i}_" . time() . ".$ext";
                        $target = $uploadDir . $filename;
                        
                        if (move_uploaded_file($files['tmp_name'][$i], $target)) {
                            $relativePath = "/public/uploads/reviews/$filename";
                            $stmtImg->execute(['rid' => $reviewId, 'path' => $relativePath]);
                        }
                    }
                }
            }

            $this->pdo->commit();
            $this->jsonResponse(201, true, 'Review submitted successfully');

        } catch (Exception $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            // Cek constraint unique (Duplicate review)
            if (strpos($e->getMessage(), 'unique_review_per_order_product') !== false) {
                $this->jsonResponse(400, false, 'You have already reviewed this product for this order');
            }
            $this->jsonResponse(500, false, $e->getMessage());
        }
    }

    // [GET] Get Reviews for Product Detail (Pagination)
    public function getReviews($productId) {
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = 5;
        $offset = ($page - 1) * $limit;

        try {
            // Query Reviews + Buyer Name + Images + Responses
            $sql = "
                SELECT 
                    r.review_id, r.rating, r.comment, r.created_at,
                    u.name as buyer_name,
                    (SELECT JSON_AGG(image_path) FROM review_images WHERE review_id = r.review_id) as images,
                    (
                        SELECT JSON_AGG(JSON_BUILD_OBJECT(
                            'responder_name', ru.name,
                            'role', ru.role,
                            'comment', rr.comment,
                            'created_at', rr.created_at
                        )) 
                        FROM review_responses rr 
                        JOIN \"user\" ru ON rr.user_id = ru.user_id 
                        WHERE rr.review_id = r.review_id
                    ) as responses
                FROM reviews r
                JOIN \"user\" u ON r.user_id = u.user_id
                WHERE r.product_id = :pid AND r.is_hidden = FALSE
                ORDER BY r.created_at DESC
                LIMIT :limit OFFSET :offset
            ";

            $stmt = $this->pdo->prepare($sql);
            $stmt->bindValue(':pid', $productId, PDO::PARAM_INT);
            $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Clean up JSON strings from Postgres
            foreach ($reviews as &$review) {
                $review['images'] = json_decode($review['images'] ?? '[]');
                $review['responses'] = json_decode($review['responses'] ?? '[]');
            }

            // Get Summary
            $stmtSum = $this->pdo->prepare("SELECT average_rating, review_count FROM product WHERE product_id = ?");
            $stmtSum->execute([$productId]);
            $summary = $stmtSum->fetch(PDO::FETCH_ASSOC);

            $this->jsonResponse(200, true, 'Success', [
                'reviews' => $reviews,
                'summary' => $summary,
                'page' => $page
            ]);
        } catch (Exception $e) {
            $this->jsonResponse(500, false, $e->getMessage());
        }
    }

    // [POST] Reply Review (Seller)
    public function replySeller() {
        AuthMiddleware::check();
        if ($_SESSION['role'] !== 'SELLER') $this->jsonResponse(403, false, 'Unauthorized');

        $userId = $_SESSION['user_id'];
        $input = json_decode(file_get_contents('php://input'), true);
        $reviewId = $input['review_id'] ?? null;
        $comment = trim($input['comment'] ?? '');

        if (!$reviewId || empty($comment)) $this->jsonResponse(400, false, 'Invalid input');

        try {
            // Cek apakah review ini milik produk dari toko seller ini
            $checkStmt = $this->pdo->prepare("
                SELECT r.review_id 
                FROM reviews r
                JOIN product p ON r.product_id = p.product_id
                JOIN store s ON p.store_id = s.store_id
                WHERE r.review_id = :rid AND s.user_id = :uid
            ");
            $checkStmt->execute(['rid' => $reviewId, 'uid' => $userId]);
            if (!$checkStmt->fetch()) $this->jsonResponse(403, false, 'You do not own this product');

            // Cek One Reply Per Review limit (untuk Seller)
            $limitStmt = $this->pdo->prepare("SELECT COUNT(*) FROM review_responses WHERE review_id = ? AND user_id = ?");
            $limitStmt->execute([$reviewId, $userId]);
            if ($limitStmt->fetchColumn() > 0) $this->jsonResponse(400, false, 'You have already replied to this review');

            // Insert Response
            $stmt = $this->pdo->prepare("INSERT INTO review_responses (review_id, user_id, comment) VALUES (?, ?, ?)");
            $stmt->execute([$reviewId, $userId, $comment]);

            $this->jsonResponse(200, true, 'Reply added');
        } catch (Exception $e) {
            $this->jsonResponse(500, false, $e->getMessage());
        }
    }

    private function jsonResponse($code, $success, $message, $data = null) {
        http_response_code($code);
        header('Content-Type: application/json');
        echo json_encode(['success' => $success, 'message' => $message, 'data' => $data]);
        exit;
    }
}

// ROUTING
header('Content-Type: application/json');
try {
    $action = $_POST['action'] ?? $_GET['action'] ?? 'create';
    $controller = new ReviewController();
    
    switch ($action) {
        case 'create':
            $controller->create();
            break;
        case 'get_reviews':
            $productId = $_GET['product_id'] ?? null;
            if ($productId) {
                $controller->getReviews($productId);
            } else {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Missing product_id']);
            }
            break;
        case 'reply':
            $controller->replySeller();
            break;
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>