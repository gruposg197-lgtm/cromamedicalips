<?php
/**
 * Autenticación del Portal: hash de claves y tokens JWT (HS256) hechos a mano.
 *
 * Lo incluye `index.php` (y `seed-admin.php`). Los tokens se firman con HMAC-SHA256 usando
 * `JWT_SECRET` de `config.php`, expiran a las 8 horas y no tienen mecanismo de revocación.
 *
 * @package CromaMedical\Portal
 */
require_once __DIR__ . '/config.php';

/**
 * Genera el hash bcrypt de una clave.
 *
 * @param string $password Clave en texto plano.
 * @return string Hash apto para guardar en `users.password_hash`.
 */
function hash_password($password) {
    return password_hash($password, PASSWORD_BCRYPT);
}

/**
 * Verifica una clave contra su hash guardado.
 *
 * @param string $password Clave en texto plano.
 * @param string $hash     Hash almacenado (bcrypt).
 * @return bool `true` si la clave coincide.
 */
function verify_password($password, $hash) {
    return password_verify($password, $hash);
}

/**
 * Codifica en Base64 URL-safe sin relleno (`=`), como exige JWT.
 *
 * @param string $data Datos binarios o texto.
 * @return string Cadena Base64URL.
 */
function base64url_encode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

/**
 * Decodifica una cadena Base64URL.
 *
 * @param string $data Cadena Base64URL.
 * @return string|false Datos decodificados, o `false` si la entrada no es válida.
 */
function base64url_decode($data) {
    return base64_decode(strtr($data, '-_', '+/'));
}

/**
 * Firma un JWT HS256 con `JWT_SECRET`, agregando `exp` = ahora + 8 horas.
 *
 * @param array<string,mixed> $payload Datos del usuario (en el portal: `id`, `role`, `name`).
 * @return string Token en formato `header.payload.firma`.
 */
function sign_token($payload) {
    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $payload['exp'] = time() + 8 * 60 * 60;
    $headerPart = base64url_encode(json_encode($header));
    $payloadPart = base64url_encode(json_encode($payload));
    $signature = base64url_encode(hash_hmac('sha256', "$headerPart.$payloadPart", JWT_SECRET, true));
    return "$headerPart.$payloadPart.$signature";
}

/**
 * Valida la firma y la expiración de un JWT.
 *
 * @param string $token Token recibido del cliente.
 * @return array<string,mixed>|null Payload decodificado, o `null` si el token es inválido o expiró.
 */
function verify_token($token) {
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;
    [$headerPart, $payloadPart, $signature] = $parts;
    $expected = base64url_encode(hash_hmac('sha256', "$headerPart.$payloadPart", JWT_SECRET, true));
    if (!hash_equals($expected, $signature)) return null;
    $payload = json_decode(base64url_decode($payloadPart), true);
    if (!$payload || (isset($payload['exp']) && time() > $payload['exp'])) return null;
    return $payload;
}

/**
 * Obtiene el token del encabezado `Authorization: Bearer <token>` de la petición actual.
 *
 * Usa `getallheaders()` si existe y, si no, `$_SERVER['HTTP_AUTHORIZATION']`.
 *
 * @return string|null Token sin el prefijo `Bearer `, o `null` si no viene.
 */
function get_bearer_token() {
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $auth = $headers['Authorization'] ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? '');
    if (strpos($auth, 'Bearer ') === 0) {
        return substr($auth, 7);
    }
    return null;
}

/**
 * Exige un token válido y, opcionalmente, que el rol del usuario esté permitido.
 *
 * Nota: si falla, escribe el JSON de error y termina con `exit`:
 * 401 `{"error":"No autenticado"}` sin token válido, 403 `{"error":"No autorizado"}` si el rol no está permitido.
 *
 * Si el token trae `mcp` (el usuario debe cambiar su clave) responde 403
 * `{"error":"Debes cambiar tu clave","mustChangePassword":true}`, salvo que `$allowPendingChange` sea `true`.
 *
 * @param string[]|null $allowedRoles Roles admitidos (`admin`, `staff`, `patient`, `company`), o `null` para cualquier rol.
 * @param bool $allowPendingChange Permite tokens con cambio de clave pendiente (solo `/me` y `/me/password`).
 * @return array<string,mixed> Payload del token (`id`, `role`, `name`, `exp`, `mcp`?).
 */
function require_auth($allowedRoles = null, $allowPendingChange = false) {
    $token = get_bearer_token();
    $payload = $token ? verify_token($token) : null;
    if (!$payload) {
        http_response_code(401);
        echo json_encode(['error' => 'No autenticado']);
        exit;
    }
    if ($allowedRoles && !in_array($payload['role'], $allowedRoles, true)) {
        http_response_code(403);
        echo json_encode(['error' => 'No autorizado']);
        exit;
    }
    if (!empty($payload['mcp']) && !$allowPendingChange) {
        http_response_code(403);
        echo json_encode(['error' => 'Debes cambiar tu clave', 'mustChangePassword' => true]);
        exit;
    }
    return $payload;
}
