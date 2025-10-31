<?php
require_once __DIR__ . '/database.php';

$schema_file = __DIR__ . '/../../database/schema.sql';
$schema_file_dummy  = __DIR__ . '/../../database/dummy.sql';

function run_migration($pdo, $schema_file) {
    echo "Mulai proses migrasi untuk: $schema_file\n";

    if (!file_exists($schema_file)) {
        throw new Exception("File skema SQL tidak ditemukan: $schema_file");
    }

    $sql_content = file_get_contents($schema_file);
    
    if (empty(trim($sql_content))) {
        echo "File skema kosong, dilewati: $schema_file\n";
        return;
    }
    
    try {
        $pdo->exec($sql_content);
        echo "Migrasi berhasil dijalankan: $schema_file\n";
        
    } catch (Exception $e) {
        echo "ERROR: Migrasi GAGAL untuk $schema_file.\n";
        echo "Pesan: " . $e->getMessage() . "\n";
        exit(1); 
    }
}

try {
    $database = new Database();
    $pdo = $database->connect();
    
    echo "Koneksi database berhasil\n";
    run_migration($pdo, $schema_file);
    
    run_migration($pdo, $schema_file_dummy);
    echo "Proses migrasi selesai\n";

} catch (Exception $e) {
    echo "PROSES MIGRASI DIHENTIKAN: " . $e->getMessage() . "\n";
    exit(1);
}
?>