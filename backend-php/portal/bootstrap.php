<?php
/**
 * Arranque común de la API del Portal.
 *
 * Lo incluye `index.php` al inicio. Al cargarse envía los encabezados CORS (restringidos al
 * dominio real) y `Content-Type: application/json`, y responde 204 y termina (`exit`) en las
 * peticiones OPTIONS de preflight. Define además los helpers de entrada/salida JSON.
 *
 * @package CromaMedical\Portal
 */
$allowed_origins = ['https://cromamedical.com', 'https://www.cromamedical.com'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
header('Access-Control-Allow-Origin: ' . (in_array($origin, $allowed_origins, true) ? $origin : 'https://cromamedical.com'));
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/**
 * Lee y decodifica el cuerpo JSON de la petición.
 *
 * @return array<string,mixed> Datos recibidos, o arreglo vacío si el cuerpo no es un JSON de objeto/arreglo.
 */
function read_json_body() {
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

/**
 * Envía una respuesta JSON con el código HTTP indicado y termina la ejecución.
 *
 * Nota: siempre termina con `exit`; el código posterior a la llamada no se ejecuta.
 *
 * @param mixed $data Datos a serializar con `json_encode()`.
 * @param int   $code Código de estado HTTP (por defecto 200).
 * @return never
 */
function respond($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}
