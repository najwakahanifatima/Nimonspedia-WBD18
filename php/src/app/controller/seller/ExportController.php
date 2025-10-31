<?php
require_once __DIR__ . '/../../middleware/authMiddleware.php';
require_once __DIR__ . '/../../model/Database.php';

class ExportController {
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

    public function exportCSV() {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                header('Content-Type: application/json');
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }

            $period = $_GET['period'] ?? 30;
            $data = $this->getExportData($storeId, $period);
            
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="store-analytics-' . date('Y-m-d') . '.csv"');
            header('Cache-Control: max-age=0');
            
            $output = fopen('php://output', 'w');
            
            // Add BOM for UTF-8
            fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF));
            
            // CSV Headers
            fputcsv($output, ['Nimonspedia Store Analytics Report']);
            fputcsv($output, ['Generated: ' . date('Y-m-d H:i:s')]);
            fputcsv($output, ['Period: ' . $this->getPeriodText($period)]);
            fputcsv($output, []); // Empty row
            
            // Store Summary
            fputcsv($output, ['RINGKASAN TOKO']);
            fputcsv($output, ['Metrik', 'Nilai']);
            fputcsv($output, ['Total Produk', $data['summary']['total_products']]);
            fputcsv($output, ['Total Orders', $data['summary']['total_orders']]);
            fputcsv($output, ['Total Revenue', 'Rp ' . number_format($data['summary']['total_revenue'], 0, ',', '.')]);
            fputcsv($output, ['Avg Order Value', 'Rp ' . number_format($data['summary']['avg_order_value'], 0, ',', '.')]);
            fputcsv($output, []); // Empty row
            
            // Products Performance
            fputcsv($output, ['PERFORMA PRODUK']);
            fputcsv($output, ['Nama Produk', 'Harga', 'Stok', 'Terjual', 'Revenue', 'Status']);
            
            foreach ($data['products'] as $product) {
                fputcsv($output, [
                    $product['product_name'],
                    'Rp ' . number_format($product['price'], 0, ',', '.'),
                    $product['stock'],
                    $product['total_sold'] ?? 0,
                    'Rp ' . number_format($product['revenue'] ?? 0, 0, ',', '.'),
                    $product['deleted_at'] ? 'Dihapus' : 'Aktif'
                ]);
            }
            
            fclose($output);
            exit;
            
        } catch (Exception $e) {
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => 'Export error: ' . $e->getMessage()]);
        }
    }

    public function exportExcel() {
        try {
            AuthMiddleware::checkSeller();
            
            $storeId = $this->getStoreId();
            if (!$storeId) {
                http_response_code(404);
                header('Content-Type: application/json');
                echo json_encode(['success' => false, 'message' => 'Store not found']);
                return;
            }

            $period = $_GET['period'] ?? 30;
            $data = $this->getExportData($storeId, $period);

            header('Content-Type: application/vnd.ms-excel; charset=utf-8');
            header('Content-Disposition: attachment; filename="store-analytics-' . date('Y-m-d') . '.xls"');
            header('Cache-Control: max-age=0');
            
            echo "<html><head><meta charset='utf-8'><style>";
            echo "table { border-collapse: collapse; width: 100%; }";
            echo "th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }";
            echo "th { background-color: #1ba098; color: white; }";
            echo ".number { text-align: right; }";
            echo "</style></head><body>";
            
            echo "<h2>Nimonspedia Store Analytics</h2>";
            echo "<p><strong>Generated:</strong> " . date('Y-m-d H:i:s') . "</p>";
            echo "<p><strong>Period:</strong> " . $this->getPeriodText($period) . "</p>";
            
            echo "<h3>Ringkasan Toko</h3>";
            echo "<table><tr><th>Metrik</th><th>Nilai</th></tr>";
            echo "<tr><td>Total Produk</td><td class='number'>" . $data['summary']['total_products'] . "</td></tr>";
            echo "<tr><td>Total Orders</td><td class='number'>" . $data['summary']['total_orders'] . "</td></tr>";
            echo "<tr><td>Total Revenue</td><td class='number'>Rp " . number_format($data['summary']['total_revenue'], 0, ',', '.') . "</td></tr>";
            echo "<tr><td>Avg Order Value</td><td class='number'>Rp " . number_format($data['summary']['avg_order_value'], 0, ',', '.') . "</td></tr>";
            echo "</table>";
            
            echo "<br><h3>Performa Produk</h3>";
            echo "<table><tr><th>Nama Produk</th><th>Harga</th><th>Stok</th><th>Terjual</th><th>Revenue</th><th>Status</th></tr>";
            
            foreach ($data['products'] as $product) {
                echo "<tr>";
                echo "<td>" . htmlspecialchars($product['product_name']) . "</td>";
                echo "<td class='number'>Rp " . number_format($product['price'], 0, ',', '.') . "</td>";
                echo "<td class='number'>" . $product['stock'] . "</td>";
                echo "<td class='number'>" . ($product['total_sold'] ?? 0) . "</td>";
                echo "<td class='number'>Rp " . number_format($product['revenue'] ?? 0, 0, ',', '.') . "</td>";
                echo "<td>" . ($product['deleted_at'] ? 'Dihapus' : 'Aktif') . "</td>";
                echo "</tr>";
            }
            echo "</table></body></html>";
            exit;
            
        } catch (Exception $e) {
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => 'Export error: ' . $e->getMessage()]);
        }
    }

    private function getExportData($storeId, $period) {
        $dateFilter = $this->getDateFilter($period);
        
        // Store Summary
        $summary = $this->getStoreSummary($storeId, $dateFilter);
        
        // Products Data
        $products = $this->getProductsData($storeId);
        
        return [
            'summary' => $summary,
            'products' => $products
        ];
    }

    private function getDateFilter($period) {
        if ($period === 'all') {
            return '';
        }
        
        $days = (int)$period;
        return " AND created_at >= NOW() - INTERVAL '{$days} days'";
    }

    private function getStoreSummary($storeId, $dateFilter) {
        // Total Products
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM product WHERE store_id = ? AND deleted_at IS NULL");
        $stmt->execute([$storeId]);
        $totalProducts = $stmt->fetchColumn();
        
        // Total Orders & Revenue dengan fix SQL
        $sql = "
            SELECT 
                COUNT(*) as total_orders,
                COALESCE(SUM(total_price), 0) as total_revenue,
                COALESCE(AVG(total_price), 0) as avg_order_value
            FROM \"order\" 
            WHERE store_id = ? AND status = 'received'";

        if (!empty($dateFilter)) {
            $sql .= $dateFilter;
        }
        
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([$storeId]);
        $orderStats = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return [
            'total_products' => (int)$totalProducts,
            'total_orders' => (int)$orderStats['total_orders'],
            'total_revenue' => (float)$orderStats['total_revenue'],
            'avg_order_value' => (float)$orderStats['avg_order_value']
        ];
    }

    private function getProductsData($storeId) {
        $stmt = $this->pdo->prepare("
            SELECT 
                p.product_name,
                p.price,
                p.stock,
                p.deleted_at,
                COALESCE(SUM(oi.quantity), 0) as total_sold,
                COALESCE(SUM(oi.quantity * oi.price_at_order), 0) as revenue
            FROM product p
            LEFT JOIN order_items oi ON p.product_id = oi.product_id
            LEFT JOIN \"order\" o ON oi.order_id = o.order_id AND o.status = 'received'
            WHERE p.store_id = ?
            GROUP BY p.product_id, p.product_name, p.price, p.stock, p.deleted_at
            ORDER BY revenue DESC, total_sold DESC
            LIMIT 100
        ");
        $stmt->execute([$storeId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    private function getPeriodText($period) {
        switch ($period) {
            case '30': return '30 Hari Terakhir';
            case '90': return '3 Bulan Terakhir';
            case '180': return '6 Bulan Terakhir';
            case '365': return '1 Tahun Terakhir';
            case 'all': return 'Semua Data';
            default: return $period . ' Hari Terakhir';
        }
    }
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $pathInfo = $_SERVER['PATH_INFO'] ?? '';
    
    error_log("ExportController - Method: $method, PathInfo: $pathInfo");
    
    $controller = new ExportController();

    if ($method === 'POST') {
        if ($pathInfo === '/csv') {
            $controller->exportCSV();
        } elseif ($pathInfo === '/excel') {
            $controller->exportExcel();
        } else {
            http_response_code(400);
            header('Content-Type: application/json');
            echo json_encode(['success' => false, 'message' => 'Invalid export format: ' . $pathInfo]);
        }
    } else {
        http_response_code(405);
        header('Content-Type: application/json');
        echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    }
} catch (Exception $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'message' => 'Fatal error: ' . $e->getMessage()
    ]);
}
?>