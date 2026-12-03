<?php
/**
 * Endpoint del formulario de Contacto.
 *
 * Se invoca con `POST /api/contacto.php` y cuerpo JSON con los campos
 * `name`, `doc`, `phone`, `email`, `program`, `message` (todos obligatorios).
 * Envía el correo a direccion.medica@cromamedical.com mediante `handle_form_submission()`.
 * El frontend lo usa a través de `VITE_CONTACTO_ENDPOINT`.
 *
 * @package CromaMedical\Formularios
 * @see ../mailer.php
 */
define('CROMA_API', true);
require __DIR__ . '/../mailer.php';

handle_form_submission('contacto', 'direccion.medica@cromamedical.com', ['name', 'doc', 'phone', 'email', 'program', 'message']);
