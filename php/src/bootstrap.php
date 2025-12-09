<?php
require __DIR__ . '/../vendor/autoload.php';

// path ke root project (for Docker: /var/www, for local: project root)
$rootPath = dirname(__DIR__, 2);

// load .env file if it exists
if (file_exists($rootPath . '/.env')) {
    $dotenv = Dotenv\Dotenv::createImmutable($rootPath);
    $dotenv->load();
} else {
    // di Docker, env vars di-pass sama docker-compose, jadi ga perlu load dari .env
}