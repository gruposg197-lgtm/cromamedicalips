<?php
/**
 * Limitador de frecuencia sencillo basado en archivos (sin dependencias ni base de datos).
 *
 * Guarda marcas de tiempo por "bucket" en un archivo dentro del directorio temporal del sistema.
 * Si no puede escribir (p. ej. temp de solo lectura), falla en abierto (no bloquea) para no
 * dejar fuera a usuarios legítimos por un problema de infraestructura.
 *
 * @package CromaMedical\Portal
 */

/**
 * Registra un intento para `$bucket` y dice si se superó el límite dentro de la ventana.
 *
 * @param string $bucket  Identificador del cubo (p. ej. "login:1.2.3.4").
 * @param int    $max     Máximo de intentos permitidos en la ventana.
 * @param int    $window  Ventana en segundos.
 * @return bool `true` si la petición debe bloquearse (ya se alcanzó el máximo).
 */
function rate_limit_blocked($bucket, $max, $window) {
    $dir = sys_get_temp_dir() . '/croma_rl';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $file = $dir . '/' . hash('sha256', $bucket) . '.json';
    $now = time();
    $fh = @fopen($file, 'c+');
    if (!$fh) return false; // fail-open: no bloquear si no se puede limitar
    @flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    $hits = json_decode($raw ?: '[]', true);
    if (!is_array($hits)) $hits = [];
    $hits = array_values(array_filter($hits, function ($t) use ($now, $window) {
        return is_int($t) && $t > $now - $window;
    }));
    $blocked = count($hits) >= $max;
    if (!$blocked) $hits[] = $now;
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($hits));
    @flock($fh, LOCK_UN);
    fclose($fh);
    return $blocked;
}

/**
 * Devuelve la IP del cliente (considera el proxy de cPanel/LiteSpeed).
 *
 * @return string IP o 'desconocida'.
 */
function client_ip() {
    $fwd = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    if ($fwd) {
        $parts = explode(',', $fwd);
        return trim($parts[0]);
    }
    return $_SERVER['REMOTE_ADDR'] ?? 'desconocida';
}
