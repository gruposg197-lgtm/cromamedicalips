<?php
/**
 * Router de la API del Portal (pacientes, empresas, personal y administrador).
 *
 * Punto de entrada único: el `.htaccess` de esta carpeta reescribe todas las peticiones a
 * este archivo. La ruta se calcula tomando lo que sigue a `/portal` en `REQUEST_URI`
 * (ej. `/api/portal/login` -> `/login`) y se despacha por método + ruta con bloques `if`
 * secuenciales; cada bloque termina con `respond()` (que hace `exit`). Si ninguno coincide
 * responde 404 `{"error":"Ruta no encontrada"}`.
 *
 * Autenticación: `Authorization: Bearer <token>` obtenido en `POST /login`. Las rutas
 * protegidas usan `require_auth()`, que responde 401/403 y termina si no hay permiso.
 * Roles: `admin`, `staff`, `patient`, `company`.
 *
 * @package CromaMedical\Portal
 */
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/docs-provider.php';
require_once __DIR__ . '/ratelimit.php';

$requestPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$portalPos = strpos($requestPath, '/portal');
$path = $portalPos !== false ? substr($requestPath, $portalPos + strlen('/portal')) : $requestPath;
$path = rtrim($path, '/');
if ($path === '') $path = '/';
$method = $_SERVER['REQUEST_METHOD'];

/**
 * `POST /login` — público (sin token).
 * Cuerpo: `{ username, password }`.
 * Respuesta: `{ token, role, name }`; 400 si faltan datos, 401 si las credenciales son incorrectas.
 */
// POST /login
if ($method === 'POST' && $path === '/login') {
    // Freno de fuerza bruta: máx. 10 intentos por IP cada 10 minutos.
    if (rate_limit_blocked('login:' . client_ip(), 10, 600)) {
        respond(['error' => 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'], 429);
    }
    $body = read_json_body();
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';
    if (!$username || !$password) respond(['error' => 'Usuario y clave son obligatorios'], 400);

    $stmt = get_db()->prepare('SELECT * FROM users WHERE username = ?');
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    if (!$user || !verify_password($password, $user['password_hash'])) {
        respond(['error' => 'Usuario o clave incorrectos'], 401);
    }
    $mustChange = !empty($user['must_change_password']);
    $claims = ['id' => (int) $user['id'], 'role' => $user['role'], 'name' => $user['full_name']];
    if ($mustChange) $claims['mcp'] = true;
    $token = sign_token($claims);
    respond([
        'token' => $token,
        'role' => $user['role'],
        'name' => $user['full_name'],
        'mustChangePassword' => $mustChange,
    ]);
}

/**
 * `GET /me` — cualquier usuario autenticado (también con cambio de clave pendiente).
 * Cuerpo: ninguno.
 * Respuesta: `{ id, role, name, mustChangePassword }` (tomados del token).
 */
// GET /me
if ($method === 'GET' && $path === '/me') {
    $user = require_auth(null, true);
    respond([
        'id' => $user['id'],
        'role' => $user['role'],
        'name' => $user['name'],
        'mustChangePassword' => !empty($user['mcp']),
    ]);
}

/**
 * `POST /me/password` — cualquier usuario autenticado (también con cambio pendiente).
 * Cuerpo: `{ currentPassword, newPassword }` (nueva: mínimo 8 caracteres y distinta de la actual).
 * Respuesta: `{ token, role, name, mustChangePassword: false }` con un token nuevo;
 * 400 si la nueva no es válida, 401 si la actual es incorrecta.
 */
// POST /me/password
if ($method === 'POST' && $path === '/me/password') {
    $auth = require_auth(null, true);
    $body = read_json_body();
    $current = $body['currentPassword'] ?? '';
    $new = $body['newPassword'] ?? '';
    if (!$current || !$new) respond(['error' => 'La clave actual y la nueva son obligatorias'], 400);
    if (strlen($new) < 8) respond(['error' => 'La nueva clave debe tener al menos 8 caracteres'], 400);
    if ($new === $current) respond(['error' => 'La nueva clave debe ser distinta de la actual'], 400);

    $db = get_db();
    $stmt = $db->prepare('SELECT * FROM users WHERE id = ?');
    $stmt->execute([(int) $auth['id']]);
    $user = $stmt->fetch();
    if (!$user) respond(['error' => 'No autenticado'], 401);
    if (!verify_password($current, $user['password_hash'])) {
        respond(['error' => 'La clave actual es incorrecta'], 401);
    }
    $db->prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?')
        ->execute([hash_password($new), (int) $user['id']]);
    $token = sign_token(['id' => (int) $user['id'], 'role' => $user['role'], 'name' => $user['full_name']]);
    respond(['token' => $token, 'role' => $user['role'], 'name' => $user['full_name'], 'mustChangePassword' => false]);
}

/**
 * `GET /admin/users` — roles: admin, staff.
 * Cuerpo: ninguno.
 * Respuesta: `{ users: [{ id, username, full_name, role, cedula, created_at, cedulas? }] }`
 * sin administradores; `cedulas` (`[{ cedula, nombre }]`) solo para usuarios `company`.
 */
// GET /admin/users
if ($method === 'GET' && $path === '/admin/users') {
    require_auth(['admin', 'staff']);
    $db = get_db();
    $users = $db->query("SELECT id, username, full_name, role, cedula, created_at FROM users WHERE role != 'admin' ORDER BY created_at DESC")->fetchAll();
    $cedulaStmt = $db->prepare('SELECT cedula, nombre FROM company_patients WHERE company_user_id = ?');
    foreach ($users as &$u) {
        if ($u['role'] === 'company') {
            $cedulaStmt->execute([$u['id']]);
            $u['cedulas'] = $cedulaStmt->fetchAll();
        }
    }
    unset($u);
    respond(['users' => $users]);
}

/**
 * `POST /admin/users/staff` — roles: admin.
 * Cuerpo: `{ username, password, fullName }`.
 * Respuesta: `{ ok: true, id }`; 400 si faltan campos o el usuario ya existe.
 */
// POST /admin/users/staff
if ($method === 'POST' && $path === '/admin/users/staff') {
    require_auth(['admin']);
    $body = read_json_body();
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';
    $fullName = $body['fullName'] ?? '';
    if (!$username || !$password || !$fullName) {
        respond(['error' => 'Faltan campos obligatorios'], 400);
    }
    try {
        $stmt = get_db()->prepare('INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, "staff", ?)');
        $stmt->execute([$username, hash_password($password), $fullName]);
        respond(['ok' => true, 'id' => (int) get_db()->lastInsertId()]);
    } catch (Exception $e) {
        respond(['error' => 'El usuario ya existe'], 400);
    }
}

/**
 * `POST /admin/users/patient` — roles: admin, staff.
 * Cuerpo: `{ username, password, fullName, cedula }`.
 * Respuesta: `{ ok: true, id }`; 400 si faltan campos o el usuario ya existe.
 */
// POST /admin/users/patient
if ($method === 'POST' && $path === '/admin/users/patient') {
    require_auth(['admin', 'staff']);
    $body = read_json_body();
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';
    $fullName = $body['fullName'] ?? '';
    $cedula = $body['cedula'] ?? '';
    if (!$username || !$password || !$fullName || !$cedula) {
        respond(['error' => 'Faltan campos obligatorios'], 400);
    }
    try {
        $stmt = get_db()->prepare('INSERT INTO users (username, password_hash, role, full_name, cedula) VALUES (?, ?, "patient", ?, ?)');
        $stmt->execute([$username, hash_password($password), $fullName, $cedula]);
        respond(['ok' => true, 'id' => (int) get_db()->lastInsertId()]);
    } catch (Exception $e) {
        respond(['error' => 'El usuario ya existe'], 400);
    }
}

/**
 * `POST /admin/users/company` — roles: admin, staff.
 * Cuerpo: `{ username, password, companyName, cedulas: [{ cedula, nombre? }] }` (al menos una cédula).
 * Respuesta: `{ ok: true, id }`; 400 si faltan campos o el usuario ya existe (transacción revertida).
 */
// POST /admin/users/company
if ($method === 'POST' && $path === '/admin/users/company') {
    require_auth(['admin', 'staff']);
    $body = read_json_body();
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';
    $companyName = $body['companyName'] ?? '';
    $cedulas = $body['cedulas'] ?? [];
    if (!$username || !$password || !$companyName || !is_array($cedulas) || count($cedulas) === 0) {
        respond(['error' => 'Faltan campos obligatorios o no hay cédulas asociadas'], 400);
    }
    $db = get_db();
    try {
        $db->beginTransaction();
        $stmt = $db->prepare('INSERT INTO users (username, password_hash, role, full_name) VALUES (?, ?, "company", ?)');
        $stmt->execute([$username, hash_password($password), $companyName]);
        $companyId = (int) $db->lastInsertId();
        $insertCedula = $db->prepare('INSERT INTO company_patients (company_user_id, cedula, nombre) VALUES (?, ?, ?)');
        foreach ($cedulas as $c) {
            if (!empty($c['cedula'])) {
                $insertCedula->execute([$companyId, $c['cedula'], $c['nombre'] ?? $c['cedula']]);
            }
        }
        $db->commit();
        respond(['ok' => true, 'id' => $companyId]);
    } catch (Exception $e) {
        $db->rollBack();
        respond(['error' => 'El usuario ya existe'], 400);
    }
}

/**
 * `DELETE /admin/users/{id}` — roles: admin.
 * Cuerpo: ninguno.
 * Respuesta: `{ ok: true }` (no borra administradores; también elimina sus cédulas asociadas).
 */
// DELETE /admin/users/{id}
if ($method === 'DELETE' && preg_match('#^/admin/users/(\d+)$#', $path, $m)) {
    require_auth(['admin']);
    $id = (int) $m[1];
    $db = get_db();
    $db->prepare('DELETE FROM company_patients WHERE company_user_id = ?')->execute([$id]);
    $db->prepare("DELETE FROM users WHERE id = ? AND role != 'admin'")->execute([$id]);
    respond(['ok' => true]);
}

/**
 * `PUT /admin/users/{id}` — roles: admin, staff.
 * Cuerpo para pacientes: `{ fullName, cedula }`.
 * Cuerpo para los demás roles: `{ companyName, cedulas: [{ cedula, nombre? }] }` (reemplaza las cédulas).
 * Respuesta: `{ ok: true }`; 404 si no existe (o es admin), 400 si faltan campos.
 */
// PUT /admin/users/{id}
if ($method === 'PUT' && preg_match('#^/admin/users/(\d+)$#', $path, $m)) {
    require_auth(['admin', 'staff']);
    $id = (int) $m[1];
    $db = get_db();

    $stmt = $db->prepare("SELECT * FROM users WHERE id = ? AND role != 'admin'");
    $stmt->execute([$id]);
    $user = $stmt->fetch();
    if (!$user) respond(['error' => 'Usuario no encontrado'], 404);

    $body = read_json_body();

    if ($user['role'] === 'patient') {
        $fullName = $body['fullName'] ?? '';
        $cedula = $body['cedula'] ?? '';
        if (!$fullName || !$cedula) respond(['error' => 'Faltan campos obligatorios'], 400);
        $db->prepare('UPDATE users SET full_name = ?, cedula = ? WHERE id = ?')->execute([$fullName, $cedula, $id]);
    } else {
        $companyName = $body['companyName'] ?? '';
        $cedulas = $body['cedulas'] ?? [];
        if (!$companyName || !is_array($cedulas) || count($cedulas) === 0) {
            respond(['error' => 'Faltan campos obligatorios o no hay cédulas asociadas'], 400);
        }
        $db->prepare('UPDATE users SET full_name = ? WHERE id = ?')->execute([$companyName, $id]);
        $db->prepare('DELETE FROM company_patients WHERE company_user_id = ?')->execute([$id]);
        $insertCedula = $db->prepare('INSERT INTO company_patients (company_user_id, cedula, nombre) VALUES (?, ?, ?)');
        foreach ($cedulas as $c) {
            if (!empty($c['cedula'])) {
                $insertCedula->execute([$id, $c['cedula'], $c['nombre'] ?? $c['cedula']]);
            }
        }
    }
    respond(['ok' => true]);
}

/**
 * `POST /admin/users/{id}/reset-password` — roles: admin.
 * Cuerpo: `{ password }` (mínimo 6 caracteres).
 * Respuesta: `{ ok: true }`; 400 si la clave es corta, 404 si no existe (o es admin).
 */
// POST /admin/users/{id}/reset-password
if ($method === 'POST' && preg_match('#^/admin/users/(\d+)/reset-password$#', $path, $m)) {
    require_auth(['admin']);
    $id = (int) $m[1];
    $body = read_json_body();
    $password = $body['password'] ?? '';
    if (!$password || strlen($password) < 8) {
        respond(['error' => 'La clave debe tener al menos 8 caracteres'], 400);
    }
    $db = get_db();
    $stmt = $db->prepare("SELECT id FROM users WHERE id = ? AND role != 'admin'");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respond(['error' => 'Usuario no encontrado'], 404);

    // La clave puesta por el administrador es temporal: el usuario debe cambiarla al entrar.
    $db->prepare('UPDATE users SET password_hash = ?, must_change_password = 1 WHERE id = ?')->execute([hash_password($password), $id]);
    respond(['ok' => true]);
}

/**
 * `GET /patient/documents` — roles: patient.
 * Cuerpo: ninguno (la cédula sale del usuario autenticado).
 * Respuesta: `{ cedula, documents: [...] }` (hasta 10 documentos); 500 si falla el proveedor.
 */
// GET /patient/documents
if ($method === 'GET' && $path === '/patient/documents') {
    $user = require_auth(['patient']);
    $stmt = get_db()->prepare('SELECT cedula FROM users WHERE id = ?');
    $stmt->execute([$user['id']]);
    $row = $stmt->fetch();
    try {
        $documents = list_latest_documents($row['cedula'], 10);
        respond(['cedula' => $row['cedula'], 'documents' => $documents]);
    } catch (Exception $e) {
        respond(['error' => 'No se pudieron cargar los documentos'], 500);
    }
}

/**
 * `GET /company/documents` — roles: company.
 * Cuerpo: ninguno.
 * Respuesta: `{ employees: [{ cedula, nombre, documents: [...] }] }` (hasta 5 documentos por cédula); 500 si falla el proveedor.
 */
// GET /company/documents
if ($method === 'GET' && $path === '/company/documents') {
    $user = require_auth(['company']);
    $stmt = get_db()->prepare('SELECT cedula, nombre FROM company_patients WHERE company_user_id = ?');
    $stmt->execute([$user['id']]);
    $rows = $stmt->fetchAll();
    try {
        $employees = [];
        foreach ($rows as $r) {
            $employees[] = [
                'cedula' => $r['cedula'],
                'nombre' => $r['nombre'],
                'documents' => list_latest_documents($r['cedula'], 5),
            ];
        }
        respond(['employees' => $employees]);
    } catch (Exception $e) {
        respond(['error' => 'No se pudieron cargar los documentos'], 500);
    }
}

/**
 * `POST /patient/documents/preview` — roles: patient.
 * Cuerpo: `{ documentId }`.
 * Respuesta: `{ kind: 'text', content }` (mock) o `{ kind: 'iframe', url }` (graph); 400 si falta documentId, 500 en error.
 */
// POST /patient/documents/preview
if ($method === 'POST' && $path === '/patient/documents/preview') {
    $user = require_auth(['patient']);
    $body = read_json_body();
    $documentId = $body['documentId'] ?? '';
    if (!$documentId) respond(['error' => 'Falta documentId'], 400);

    $stmt = get_db()->prepare('SELECT cedula FROM users WHERE id = ?');
    $stmt->execute([$user['id']]);
    $row = $stmt->fetch();
    try {
        respond(get_document_preview($row['cedula'], $documentId));
    } catch (Exception $e) {
        error_log('Preview paciente falló: ' . $e->getMessage());
        respond(['error' => 'No se pudo generar la vista previa'], 500);
    }
}

/**
 * `POST /company/documents/preview` — roles: company.
 * Cuerpo: `{ cedula, documentId }` (la cédula debe estar asociada a la empresa).
 * Respuesta: `{ kind: 'text', content }` o `{ kind: 'iframe', url }`; 400 si faltan datos, 403 si la cédula no es de la empresa, 500 en error.
 */
// POST /company/documents/preview
if ($method === 'POST' && $path === '/company/documents/preview') {
    $user = require_auth(['company']);
    $body = read_json_body();
    $cedula = $body['cedula'] ?? '';
    $documentId = $body['documentId'] ?? '';
    if (!$cedula || !$documentId) respond(['error' => 'Faltan datos'], 400);

    $stmt = get_db()->prepare('SELECT 1 FROM company_patients WHERE company_user_id = ? AND cedula = ?');
    $stmt->execute([$user['id'], $cedula]);
    if (!$stmt->fetch()) respond(['error' => 'No autorizado'], 403);

    try {
        respond(get_document_preview($cedula, $documentId));
    } catch (Exception $e) {
        error_log('Preview empresa falló: ' . $e->getMessage());
        respond(['error' => 'No se pudo generar la vista previa'], 500);
    }
}

respond(['error' => 'Ruta no encontrada'], 404);
