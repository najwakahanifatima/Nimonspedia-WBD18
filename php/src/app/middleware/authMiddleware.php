<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
class AuthMiddleware {
    
    public static function check() {
        if (!isset($_SESSION['user_id'])) {
            self::unauthorized();
        }
    }
    
    public static function checkRole($allowedRoles) {
        self::check();
        
        $userRole = $_SESSION['role'] ?? '';
        
        if (!in_array($userRole, $allowedRoles)) {
            self::forbidden($allowedRoles, $userRole);
        }
    }
    
    public static function checkBuyer() {
        self::checkRole(['BUYER']);
    }
    
    public static function checkSeller() {
        self::checkRole(['SELLER']);
    }
    
    public static function checkAdmin() {
        self::checkRole(['ADMIN']);
    }
    
    public static function checkOwnership($resourceUserId) {
        self::check();
        
        $currentUserId = $_SESSION['user_id'] ?? 0;
        
        if ($currentUserId != $resourceUserId) {
            http_response_code(403);
            header('Content-Type: application/json');
            echo json_encode([
                'success' => false,
                'message' => 'Access denied. You can only access your own resources.'
            ]);
            exit;
        }
    }
    
    public static function getUser() {
        if (!isset($_SESSION['user_id'])) {
            return null;
        }
        
        return [
            'user_id' => $_SESSION['user_id'],
            'email' => $_SESSION['email'] ?? '',
            'role' => $_SESSION['role'] ?? '',
            'name' => $_SESSION['name'] ?? '',
            'address' => $_SESSION['address'] ?? '',
            'store_id' => $_SESSION['store_id'] ?? null,
        ];
    }
    
    public static function isAuthenticated() {
        return isset($_SESSION['user_id']);
    }
    
    public static function hasRole($role) {
        if (!self::isAuthenticated()) {
            return false;
        }
        
        return ($_SESSION['role'] ?? '') === $role;
    }
    
    private static function unauthorized() {
        http_response_code(401);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'message' => 'Unauthorized. Please login first.',
            'error_code' => 'AUTH_REQUIRED'
        ]);
        exit;
    }
    
    private static function forbidden($requiredRoles, $currentRole) {
        http_response_code(403);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'message' => 'Access denied. Insufficient permissions.',
            'error_code' => 'INSUFFICIENT_PERMISSIONS',
            'required_roles' => $requiredRoles,
            'your_role' => $currentRole
        ]);
        exit;
    }
}
?>