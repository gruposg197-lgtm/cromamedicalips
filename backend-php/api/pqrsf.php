<?php
/**
 * Endpoint del formulario PQRSF (peticiones, quejas, reclamos, sugerencias y felicitaciones).
 *
 * Se invoca con `POST /api/pqrsf.php` y cuerpo JSON con los campos
 * `name`, `doc`, `phone`, `email`, `tipo`, `message` (todos obligatorios).
 * Envía el correo a calidad@cromamedical.com mediante `handle_form_submission()`.
 * El frontend lo usa a través de `VITE_PQRSF_ENDPOINT`.
 *
 * @package CromaMedical\Formularios
 * @see ../mailer.php
 */
define('CROMA_API', true);
require __DIR__ . '/../mailer.php';

handle_form_submission('PQRSF', 'calidad@cromamedical.com', ['name', 'doc', 'phone', 'email', 'tipo', 'message']);
