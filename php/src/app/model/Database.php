<?php
class Database {
    private $host;
    private $db;
    private $user;
    private $pass;
    private $port;
    private $pdo;

    public function __construct() {
        $this->host = 'db';
        $this->db   = 'nimonspedia_db';
        $this->user = 'postgres';
        $this->pass = 'owen';
        $this->port = '5432';
    }

    public function connect() {
        if ($this->pdo === null) {
            $dsn = "pgsql:host={$this->host};port={$this->port};dbname={$this->db}";
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];
            
            try {
                $this->pdo = new PDO($dsn, $this->user, $this->pass, $options);
            } catch (PDOException $e) {
                throw new PDOException("Database connection failed: " . $e->getMessage());
            }
        }
        
        return $this->pdo;
    }
}
?>