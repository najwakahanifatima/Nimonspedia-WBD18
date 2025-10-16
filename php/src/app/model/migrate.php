<?php

$host = 'localhost';
$db   = 'nimonspedia_db'; 
$user = 'postgres';
$pass = 'owen';
$port = '5432';
$schema_file =__DIR__ . '/../../database/schema.sql';

function get_pdo_connection($host, $db, $user, $pass, $port) {
    $dsn = "pgsql:host=$host;port=$port;dbname=$db";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];
    
    try {
        $pdo = new PDO($dsn, $user, $pass, $options);
        echo "Koneksi database berhasil\n";
        return $pdo;
    } catch (\PDOException $e) {
        echo "KONEKSI GAGAL: " . $e->getMessage() . "\n";
        throw new \PDOException("Koneksi gagal ke database.", (int)$e->getCode());
    }
}

function run_migration($pdo, $schema_file) {
    echo "Memulai proses migrasi skema\n";

    if (!file_exists($schema_file)) {
        throw new \Exception("File skema SQL tidak ditemukan: $schema_file");
    }

    $sql_content = file_get_contents($schema_file);
    
    $statements = array_filter(array_map('trim', explode(';', $sql_content)));

    $pdo->beginTransaction();
    $executed_count = 0;
    
    try {
        foreach ($statements as $statement) {
            if (empty($statement)) continue;
            
            $statement_with_semicolon = $statement . ';';
            
            $pdo->exec($statement_with_semicolon);
            $executed_count++;
        }

        $pdo->commit();
        echo "Migrasi berhasil dijalankan (Total $executed_count statement)\n";
        
    } catch (\Exception $e) {
        $pdo->rollBack();
        echo "ERROR: Migrasi GAGAL.\n";
        echo "Pesan: " . $e->getMessage() . "\n";
        exit(1); 
    }
}

try {
    $pdo = get_pdo_connection($host, $db, $user, $pass, $port);
    run_migration($pdo, $schema_file);
} catch (\Exception $e) {
    echo "PROSES MIGRASI DIHENTIKAN: " . $e->getMessage() . "\n";
    exit(1);
}
?>