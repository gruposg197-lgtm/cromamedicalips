<?php
/**
 * Conexión MySQL del Portal vía PDO.
 *
 * Lo incluyen `index.php`, `seed-admin.php` y los scripts `migrate*.php`. Las credenciales
 * (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`) vienen de `config.php`. Esquema en `schema.sql`.
 *
 * @package CromaMedical\Portal
 */
require_once __DIR__ . '/config.php';

/**
 * Devuelve la conexión PDO compartida (se crea una sola vez por petición).
 *
 * Configurada con `ERRMODE_EXCEPTION`, `FETCH_ASSOC` y charset `utf8mb4`.
 *
 * @return PDO Conexión a la base de datos.
 * @throws PDOException Si no se puede conectar a MySQL.
 */
function get_db() {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}
