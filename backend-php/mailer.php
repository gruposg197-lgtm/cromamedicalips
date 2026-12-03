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

    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(['error' => 'JSON inválido']);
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

    $subject = '[Croma Medical] Nueva solicitud de ' . $form;

    $lines = [];
    foreach ($data as $key => $value) {
        if (is_scalar($value)) {
            $lines[] = $key . ': ' . $value;
        }
    }
    $lines[] = '---';
    $lines[] = 'Consentimiento aceptado el: ' . date('Y-m-d H:i:s') . ' (hora del servidor)';
    $lines[] = 'IP del remitente: ' . ($_SERVER['REMOTE_ADDR'] ?? 'desconocida');
    $body = implode("\n", $lines);

    $headers = implode("\r\n", [
        'From: Sitio web Croma Medical <no-reply@cromamedical.com>',
        'Reply-To: ' . $data['email'],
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
