<?php
/**
 * Migración inicial: crea las tablas `users` y `company_patients` si no existen.
 *
 * Invocación: una sola vez por navegador con `GET migrate.php?key=SETUP_KEY`
 * (responde 403 "Acceso denegado." si la clave no coincide). Responde en texto plano.
 *
 * IMPORTANTE: BORRA este archivo del servidor inmediatamente después de usarlo. La clave
 * `SETUP_KEY` viaja en la URL y queda registrada en texto plano en los logs de acceso del hosting.
 *
 * @package CromaMedical\Portal
 */
// Script de un solo uso para crear las tablas del portal. Visítalo una vez:
//   https://tu-dominio.com/api/portal/migrate.php?key=TU_SETUP_KEY
// Después, BORRA este archivo del servidor.

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';

header('Content-Type: text/plain; charset=utf-8');

if (!defined('SETUP_KEY') || !isset($_GET['key']) || !hash_equals(SETUP_KEY, $_GET['key'])) {
    http_response_code(403);
    echo "Acceso denegado.";
    exit;
}

$db = get_db();

$db->exec("
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(190) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin','patient','company') NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    cedula VARCHAR(50) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
");

$db->exec("
  CREATE TABLE IF NOT EXISTS company_patients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company_user_id INT NOT NULL,
    cedula VARCHAR(50) NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
");

echo "Tablas creadas (o ya existian).\n";
echo "IMPORTANTE: borra este archivo (migrate.php) del servidor ahora mismo.";
