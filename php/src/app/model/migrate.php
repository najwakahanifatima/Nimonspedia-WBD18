<?php
require_once __DIR__ . '/database.php';

$schema_file = __DIR__ . '/../../database/schema.sql';
$schema_file_dummy  = __DIR__ . '/../../database/dummy.sql';

function run_migration($pdo, $schema_file) {
    echo "Mulai proses migrasi skema\n";

    if (!file_exists($schema_file)) {
        throw new Exception("File skema SQL tidak ditemukan: $schema_file");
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
        
    } catch (Exception $e) {
        $pdo->rollBack();
        echo "ERROR: Migrasi GAGAL.\n";
        echo "Pesan: " . $e->getMessage() . "\n";
        exit(1); 
    }
}

try {
    $database = new Database();
    $pdo = $database->connect();
    
    echo "Koneksi database berhasil\n";
    
    run_migration($pdo, $schema_file);
    // run_migration($pdo, $schema_file_dummy);

    echo "Migrasi Selesai\n";

} catch (Exception $e) {
    echo "PROSES MIGRASI DIHENTIKAN: " . $e->getMessage() . "\n";
    exit(1);
}
?>