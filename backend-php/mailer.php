<?php
/**
 * Lógica compartida de los formularios Contacto y PQRSF del sitio.
 *
 * No es un endpoint: lo incluyen `api/contacto.php` y `api/pqrsf.php`, que definen la
 * constante `CROMA_API` antes del `require`. Si se pide directamente por HTTP responde 403.
 * El envío se hace con `mail()` nativo de PHP (sin SMTP ni dependencias externas).
 *
 * @package CromaMedical\Formularios
 */
if (!defined('CROMA_API')) {
    http_response_code(403);
    exit;
}

/**
 * Límites de longitud por campo (caracteres). Evita correos gigantes y abuso.
 */
const CROMA_FIELD_LIMITS = [
    'name' => 120,
    'doc' => 30,
    'phone' => 30,
    'email' => 190,
    'program' => 100,
    'tipo' => 100,
    'message' => 5000,
];

/**
 * Limitador de frecuencia por archivo (sin BD). Falla en abierto si no puede escribir.
 *
 * @param string $bucket Identificador (p. ej. "form:1.2.3.4").
 * @param int    $max    Máximo de envíos en la ventana.
 * @param int    $window Ventana en segundos.
 * @return bool `true` si debe bloquearse.
 */
function croma_rate_limit_blocked($bucket, $max, $window) {
    $dir = sys_get_temp_dir() . '/croma_rl';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $file = $dir . '/' . hash('sha256', $bucket) . '.json';
    $now = time();
    $fh = @fopen($file, 'c+');
    if (!$fh) return false;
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
 * IP del cliente considerando el proxy del hosting.
 *
 * @return string
 */
function croma_client_ip() {
    $fwd = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    if ($fwd) {
        $parts = explode(',', $fwd);
        return trim($parts[0]);
    }
    return $_SERVER['REMOTE_ADDR'] ?? 'desconocida';
}

/**
 * Atiende una petición de formulario: aplica CORS, valida el JSON recibido y envía el correo.
 *
 * Solo acepta POST (OPTIONS responde 204 para el preflight). Exige que los campos indicados
 * no estén vacíos y que `email` sea un correo válido. El cuerpo del correo incluye todos los
 * campos escalares recibidos, la fecha de aceptación del consentimiento y la IP del remitente.
 * Responde `{"ok": true}` si `mail()` tuvo éxito, o `{"error": "..."}` con 400/405/500.
 *
 * Nota: termina la ejecución con `exit` en OPTIONS (204) y en cualquier error de
 * validación (400/405); no lanza excepciones.
 *
 * @param string   $form           Nombre del formulario usado en el asunto (ej. 'contacto', 'PQRSF').
 * @param string   $to             Dirección de destino del correo.
 * @param string[] $requiredFields Claves del JSON que son obligatorias.
 * @return void Escribe la respuesta JSON directamente.
 */
function handle_form_submission($form, $to, $requiredFields) {
    $allowed_origins = ['https://cromamedical.com', 'https://www.cromamedical.com'];
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    header('Access-Control-Allow-Origin: ' . (in_array($origin, $allowed_origins, true) ? $origin : 'https://cromamedical.com'));
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Content-Type: application/json; charset=utf-8');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        echo json_encode(['error' => 'Método no permitido']);
        exit;
    }

    $raw = file_get_contents('php://input');
    if (strlen($raw) > 20000) {
        http_response_code(413);
        echo json_encode(['error' => 'La solicitud es demasiado grande']);
        exit;
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['error' => 'JSON inválido']);
        exit;
    }

    // Honeypot: un campo oculto que los humanos nunca llenan. Si viene con valor es un bot;
    // respondemos "ok" sin enviar nada para no darle pistas.
    if (!empty($data['website'])) {
        echo json_encode(['ok' => true]);
        exit;
    }

    // Límite anti-abuso: máx. 5 envíos por IP cada hora.
    if (croma_rate_limit_blocked('form:' . croma_client_ip(), 5, 3600)) {
        http_response_code(429);
        echo json_encode(['error' => 'Has enviado demasiadas solicitudes. Intenta más tarde.']);
        exit;
    }

    $missing = array_values(array_filter($requiredFields, function ($field) use ($data) {
        return empty($data[$field]);
    }));
    if ($missing) {
        http_response_code(400);
        echo json_encode(['error' => 'Faltan campos: ' . implode(', ', $missing)]);
        exit;
    }

    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Correo inválido']);
        exit;
    }

    // Validación de longitud de cada campo esperado.
    foreach ($requiredFields as $field) {
        $limit = CROMA_FIELD_LIMITS[$field] ?? 255;
        if (mb_strlen((string) $data[$field]) > $limit) {
            http_response_code(400);
            echo json_encode(['error' => "El campo '$field' es demasiado largo (máx. $limit caracteres)"]);
            exit;
        }
    }

    $subject = '[Croma Medical] Nueva solicitud de ' . $form;

    // El cuerpo se arma SOLO con los campos esperados (lista blanca), nunca con
    // claves arbitrarias que un atacante pudiera inyectar en el JSON.
    $lines = [];
    foreach ($requiredFields as $field) {
        $lines[] = $field . ': ' . str_replace(["\r", "\n"], ' ', (string) $data[$field]);
    }
    foreach (['consent', 'marketingConsent'] as $opt) {
        if (isset($data[$opt]) && is_scalar($data[$opt])) {
            $lines[] = $opt . ': ' . str_replace(["\r", "\n"], ' ', (string) $data[$opt]);
        }
    }
    $lines[] = '---';
    $lines[] = 'Consentimiento aceptado el: ' . date('Y-m-d H:i:s') . ' (hora del servidor)';
    $lines[] = 'IP del remitente: ' . croma_client_ip();
    $body = implode("\n", $lines);

    // Reply-To saneado: nunca permitir saltos de línea (inyección de cabeceras de correo).
    $replyTo = str_replace(["\r", "\n", '%0a', '%0d', '%0A', '%0D'], '', $data['email']);
    $headers = implode("\r\n", [
        'From: Sitio web Croma Medical <no-reply@cromamedical.com>',
        'Reply-To: ' . $replyTo,
        'Content-Type: text/plain; charset=UTF-8',
    ]);

    $sent = @mail($to, $subject, $body, $headers);

    if ($sent) {
        echo json_encode(['ok' => true]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'No se pudo enviar el correo']);
    }
}
