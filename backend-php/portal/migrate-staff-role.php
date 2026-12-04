<?php
/**
 * Migración: agrega el valor `staff` al ENUM `users.role`.
 *
 * Invocación: una sola vez por navegador con `GET migrate-staff-role.php?key=SETUP_KEY`
 * (responde 403 "Acceso denegado." si la clave no coincide). Responde en texto plano.
 *
 * IMPORTANTE: BORRA este archivo del servidor inmediatamente después de usarlo. La clave
 * `SETUP_KEY` viaja en la URL y queda registrada en texto plano en los logs de acceso del hosting.
 *
 * @package CromaMedical\Portal
 */
// Script de un solo uso: agrega el rol 'staff' al ENUM de la tabla users.
//   https://tu-dominio.com/api/portal/migrate-staff-role.php?key=TU_SETUP_KEY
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
$db->exec("ALTER TABLE users MODIFY role ENUM('admin','patient','company','staff') NOT NULL");

echo "Rol 'staff' agregado.\n";
echo "IMPORTANTE: borra este archivo (migrate-staff-role.php) del servidor ahora mismo.";
