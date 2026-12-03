<?php
/**
 * Proveedor de documentos del Portal (conceptos médicos por cédula).
 *
 * Lo incluye `index.php`. Según la constante `DOC_PROVIDER` de `config.php`:
 * - `'mock'`: lee archivos locales de `portal/mock-sgd/<cedula>/`.
 * - `'graph'`: consulta Microsoft Graph sobre la biblioteca de SharePoint configurada
 *   (`MS_*` en `config.php`), buscando recursivamente carpetas `CC {cedula} - {nombre}`
 *   bajo `MS_BASE_FOLDER_PATH`.
 *
 * Cada documento se representa como arreglo con `id`, `name`, `modifiedAt` (ISO 8601),
 * `sizeKb` y, en modo graph, `viewUrl`, `downloadUrl` y opcionalmente `medico`.
 *
 * @package CromaMedical\Portal
 */
require_once __DIR__ . '/config.php';

/**
 * Lista los documentos más recientes de una cédula con el proveedor configurado.
 *
 * @param string $cedula Número de cédula del paciente.
 * @param int    $limit  Máximo de documentos a devolver.
 * @return array<int,array<string,mixed>> Documentos ordenados del más reciente al más antiguo.
 * @throws Exception En modo graph, si falla cualquier llamada a Microsoft Graph.
 */
function list_latest_documents($cedula, $limit = 5) {
    if (DOC_PROVIDER === 'graph') {
        return list_graph_documents($cedula, $limit);
    }
    return list_mock_documents($cedula, $limit);
}

/**
 * Lista documentos desde la carpeta local `mock-sgd/<cedula>/` (modo de prueba).
 *
 * @param string $cedula Número de cédula (se aplica `basename()` para evitar recorrer rutas).
 * @param int    $limit  Máximo de documentos a devolver.
 * @return array<int,array<string,mixed>> Documentos (`id`, `name`, `modifiedAt`, `sizeKb`), o `[]` si no existe la carpeta.
 */
function list_mock_documents($cedula, $limit) {
    $folder = __DIR__ . '/mock-sgd/' . basename($cedula);
    if (!is_dir($folder)) return [];
    $files = array_values(array_filter(scandir($folder), function ($f) {
        return $f !== '.' && $f !== '..';
    }));
    $docs = array_map(function ($name) use ($folder) {
        $path = $folder . '/' . $name;
        return [
            'id' => $name,
            'name' => $name,
            'modifiedAt' => date('c', filemtime($path)),
            'sizeKb' => max(1, (int) round(filesize($path) / 1024)),
        ];
    }, $files);
    usort($docs, function ($a, $b) {
        return strcmp($b['modifiedAt'], $a['modifiedAt']);
    });
    return array_slice($docs, 0, $limit);
}

// --- Microsoft Graph (SharePoint Online) ---
/**
 * Obtiene un token de acceso de Microsoft Graph (flujo client_credentials).
 *
 * Se cachea en memoria durante la petición y se renueva si le quedan menos de 30 s.
 *
 * @return string Token de acceso.
 * @throws Exception Si Azure AD rechaza la autenticación.
 */
function get_graph_token() {
    static $cache = null;
    if ($cache && $cache['expires'] > time() + 30) {
        return $cache['token'];
    }
    $ch = curl_init('https://login.microsoftonline.com/' . MS_TENANT_ID . '/oauth2/v2.0/token');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'client_id' => MS_CLIENT_ID,
            'client_secret' => MS_CLIENT_SECRET,
            'scope' => 'https://graph.microsoft.com/.default',
            'grant_type' => 'client_credentials',
        ]),
    ]);
    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($status >= 300) {
        throw new Exception('No se pudo autenticar con Microsoft Graph: ' . $response);
    }
    $data = json_decode($response, true);
    $cache = ['token' => $data['access_token'], 'expires' => time() + $data['expires_in']];
    return $cache['token'];
}

/**
 * Hace un GET autenticado contra Microsoft Graph.
 *
 * @param string $url   URL completa del recurso de Graph.
 * @param string $token Token de acceso.
 * @return array{0:int,1:mixed} Código HTTP y cuerpo JSON decodificado.
 */
function graph_get($url, $token) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ["Authorization: Bearer $token"],
    ]);
    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$status, json_decode($response, true)];
}

/**
 * Hace un POST autenticado con cuerpo JSON contra Microsoft Graph.
 *
 * @param string       $url   URL completa del recurso de Graph.
 * @param string       $token Token de acceso.
 * @param array|object $body  Cuerpo a enviar como JSON.
 * @return array{0:int,1:mixed} Código HTTP y cuerpo JSON decodificado.
 */
function graph_post($url, $token, $body = []) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POSTFIELDS => json_encode($body),
        CURLOPT_HTTPHEADER => ["Authorization: Bearer $token", 'Content-Type: application/json'],
    ]);
    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$status, json_decode($response, true)];
}

/**
 * Resuelve el ID de la biblioteca de documentos (drive) del sitio de SharePoint.
 *
 * Usa `MS_SITE_HOSTNAME`, `MS_SITE_PATH` y `MS_LIBRARY_NAME` (por defecto 'Documents');
 * si no encuentra la biblioteca por nombre usa la primera. Se cachea durante la petición.
 *
 * @param string $token Token de acceso.
 * @return string ID del drive.
 * @throws Exception Si no se resuelve el sitio, no se listan las bibliotecas o no hay ninguna.
 */
function get_site_drive_id($token) {
    static $driveId = null;
    if ($driveId) return $driveId;

    $hostname = MS_SITE_HOSTNAME;
    $sitePath = MS_SITE_PATH;
    [$status, $site] = graph_get("https://graph.microsoft.com/v1.0/sites/$hostname:$sitePath", $token);
    if ($status >= 300) throw new Exception('No se pudo resolver el sitio de SharePoint');

    [$status, $drives] = graph_get("https://graph.microsoft.com/v1.0/sites/{$site['id']}/drives", $token);
    if ($status >= 300) throw new Exception('No se pudieron listar las bibliotecas del sitio');

    $libraryName = defined('MS_LIBRARY_NAME') ? MS_LIBRARY_NAME : 'Documents';
    $drive = null;
    foreach ($drives['value'] as $d) {
        if ($d['name'] === $libraryName) {
            $drive = $d;
            break;
        }
    }
    $drive = $drive ?: ($drives['value'][0] ?? null);
    if (!$drive) throw new Exception('No se encontró la biblioteca de documentos indicada');

    $driveId = $drive['id'];
    return $driveId;
}

/**
 * Resuelve el ID de la carpeta base `MS_BASE_FOLDER_PATH` dentro del drive.
 *
 * Se cachea durante la petición.
 *
 * @param string $token   Token de acceso.
 * @param string $driveId ID del drive.
 * @return string ID del elemento de la carpeta base.
 * @throws Exception Si la ruta no existe o Graph responde con error.
 */
function get_base_folder_id($token, $driveId) {
    static $baseFolderId = null;
    if ($baseFolderId) return $baseFolderId;

    $basePath = defined('MS_BASE_FOLDER_PATH') ? MS_BASE_FOLDER_PATH : '';
    $encodedPath = implode('/', array_map('rawurlencode', explode('/', trim($basePath, '/'))));
    [$status, $item] = graph_get("https://graph.microsoft.com/v1.0/drives/$driveId/root:/$encodedPath", $token);
    if ($status >= 300) throw new Exception('No se pudo resolver la carpeta base');

    $baseFolderId = $item['id'];
    return $baseFolderId;
}

/**
 * Convierte un driveItem de Graph al formato de documento del Portal.
 *
 * @param array<string,mixed> $item driveItem de tipo archivo.
 * @return array<string,mixed> `id`, `name`, `modifiedAt`, `sizeKb`, `viewUrl`, `downloadUrl`.
 */
function map_file_item($item) {
    return [
        'id' => $item['id'],
        'name' => $item['name'],
        'modifiedAt' => $item['lastModifiedDateTime'],
        'sizeKb' => max(1, (int) round($item['size'] / 1024)),
        'viewUrl' => $item['webUrl'] ?? null,
        'downloadUrl' => $item['@microsoft.graph.downloadUrl'] ?? null,
    ];
}

// Extracción ligera de texto de PDF (sin librerías externas): descomprime los streams
// FlateDecode y recupera los fragmentos entre paréntesis de los operadores Tj/TJ.
/**
 * Extrae texto aproximado de un PDF.
 *
 * @param string $bytes Contenido binario del PDF.
 * @return string Texto concatenado (puede quedar vacío si el PDF no usa FlateDecode).
 */
function extract_text_from_pdf($bytes) {
    $text = '';
    if (preg_match_all('/stream\r?\n(.*?)endstream/s', $bytes, $matches)) {
        foreach ($matches[1] as $stream) {
            $decoded = @gzuncompress(rtrim($stream, "\r\n"));
            if ($decoded === false) continue;
            if (preg_match_all('/\((?:[^()\\\\]|\\\\.)*\)/', $decoded, $parts)) {
                foreach ($parts[0] as $part) {
                    $clean = substr($part, 1, -1);
                    $clean = str_replace(['\\(', '\\)', '\\\\'], ['(', ')', '\\'], $clean);
                    $text .= $clean . ' ';
                }
            }
        }
    }
    return $text;
}

// Los documentos clínicos de Croma Medical terminan con una línea de firma electrónica,
// p.ej.: "Firmado Electrónicamente: MD RODRIGO ALEJANDRO MÉNDEZ GUZMÁN, CC 1032395042".
/**
 * Obtiene el nombre del médico firmante a partir de la línea "Firmado Electrónicamente".
 *
 * @param string $bytes Contenido binario del PDF.
 * @return string|null Nombre del profesional (sin el prefijo "MD"), o `null` si no se encuentra.
 */
function extract_professional_name($bytes) {
    $text = extract_text_from_pdf($bytes);
    if (preg_match('/Firmado\s+Electr[oó]nicamente:\s*(?:MD\s+)?([A-ZÁÉÍÓÚÑ.\s]{4,80}?)\s*,\s*CC/iu', $text, $m)) {
        return trim(preg_replace('/\s+/', ' ', $m[1]));
    }
    return null;
}

/**
 * Descarga un PDF y extrae el nombre del médico firmante.
 *
 * Nunca lanza: cualquier fallo de descarga o de extracción devuelve `null`.
 *
 * @param string $downloadUrl URL de descarga temporal (`@microsoft.graph.downloadUrl`).
 * @return string|null Nombre del profesional, o `null`.
 */
function fetch_professional_from_pdf($downloadUrl) {
    $ch = curl_init($downloadUrl);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true]);
    $bytes = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($status >= 300 || !$bytes) return null;
    try {
        return extract_professional_name($bytes);
    } catch (Exception $e) {
        return null;
    }
}

// Excluye documentos administrativos (autorizaciones y hojas de asistencia) según la
// nomenclatura del instructivo de facturación: solo deben quedar los conceptos médicos
// (historias clínicas, evoluciones, actas, etc.).
/**
 * Indica si un archivo es administrativo (nombre que empieza por `AUT` o `AS-`).
 *
 * @param string $name Nombre del archivo.
 * @return bool `true` si debe excluirse del portal.
 */
function is_administrative_document($name) {
    $upper = strtoupper(trim($name));
    return strpos($upper, 'AUT') === 0 || strpos($upper, 'AS-') === 0;
}

/**
 * Indica si un driveItem es una carpeta de paciente para la cédula dada
 * (nombre que empieza por `CC` y contiene la cédula).
 *
 * @param array<string,mixed> $item   driveItem devuelto por la búsqueda de Graph.
 * @param string              $cedula Número de cédula.
 * @return bool
 */
function is_patient_folder($item, $cedula) {
    if (!isset($item['folder'])) return false;
    $name = strtoupper(trim($item['name']));
    return strpos($name, 'CC') === 0 && strpos($name, $cedula) !== false;
}

/**
 * Lista los hijos directos de una carpeta (hasta 200 elementos).
 *
 * @param string $token   Token de acceso.
 * @param string $driveId ID del drive.
 * @param string $itemId  ID de la carpeta.
 * @return array<int,array<string,mixed>> driveItems hijos.
 * @throws Exception Si Graph responde con error.
 */
function get_children($token, $driveId, $itemId) {
    [$status, $data] = graph_get("https://graph.microsoft.com/v1.0/drives/$driveId/items/$itemId/children?\$top=200", $token);
    if ($status >= 300) throw new Exception('No se pudo listar el contenido de la carpeta');
    return $data['value'] ?? [];
}

// Las carpetas de cada paciente siguen el patrón "CC {cedula} - {nombre}" y pueden estar
// anidadas en cualquier nivel (aseguradora/programa/año/mes), así que en vez de asumir una
// ruta fija, se busca el nombre de la carpeta en todo el árbol documental.
/**
 * Lista los documentos de una cédula desde SharePoint vía Microsoft Graph.
 *
 * Reúne los archivos de todas las carpetas de paciente encontradas (y de sus subcarpetas
 * de un nivel), excluye documentos administrativos, elimina duplicados, ordena por fecha
 * de modificación descendente y, para los PDF, intenta extraer el médico firmante (`medico`).
 *
 * @param string $cedula Número de cédula.
 * @param int    $limit  Máximo de documentos a devolver.
 * @return array<int,array<string,mixed>> Documentos mapeados con `map_file_item()`.
 * @throws Exception Si falla la autenticación o cualquier consulta a Graph.
 */
function list_graph_documents($cedula, $limit) {
    $token = get_graph_token();
    $driveId = get_site_drive_id($token);
    $baseFolderId = get_base_folder_id($token, $driveId);

    $query = rawurlencode($cedula);
    [$status, $searchData] = graph_get(
        "https://graph.microsoft.com/v1.0/drives/$driveId/items/$baseFolderId/search(q='$query')",
        $token
    );
    if ($status >= 300) throw new Exception('No se pudo buscar la carpeta del paciente');

    $patientFolders = array_filter($searchData['value'] ?? [], function ($item) use ($cedula) {
        return is_patient_folder($item, $cedula);
    });

    $files = [];
    foreach ($patientFolders as $folder) {
        $children = get_children($token, $driveId, $folder['id']);
        foreach ($children as $child) {
            if (isset($child['file'])) {
                if (!is_administrative_document($child['name'])) $files[] = $child;
            } elseif (isset($child['folder'])) {
                $grandchildren = get_children($token, $driveId, $child['id']);
                foreach ($grandchildren as $gc) {
                    if (isset($gc['file']) && !is_administrative_document($gc['name'])) $files[] = $gc;
                }
            }
        }
    }

    $seen = [];
    $unique = [];
    foreach ($files as $f) {
        if (isset($seen[$f['id']])) continue;
        $seen[$f['id']] = true;
        $unique[] = $f;
    }

    usort($unique, function ($a, $b) {
        return strcmp($b['lastModifiedDateTime'], $a['lastModifiedDateTime']);
    });

    $limited = array_slice($unique, 0, $limit);
    $mapped = [];
    foreach ($limited as $item) {
        $doc = map_file_item($item);
        if (preg_match('/\.pdf$/i', $item['name']) && $doc['downloadUrl']) {
            $doc['medico'] = fetch_professional_from_pdf($doc['downloadUrl']);
        }
        $mapped[] = $doc;
    }
    return $mapped;
}

/**
 * Devuelve la vista previa de un documento local de `mock-sgd/` como texto.
 *
 * @param string $cedula     Número de cédula.
 * @param string $documentId Nombre del archivo (se aplica `basename()`).
 * @return array{kind:string,content:string} `['kind' => 'text', 'content' => ...]`.
 * @throws Exception Si el documento no existe.
 */
function get_mock_preview($cedula, $documentId) {
    $folder = realpath(__DIR__ . '/mock-sgd/' . basename($cedula));
    $filePath = $folder ? $folder . '/' . basename($documentId) : null;
    if (!$folder || !$filePath || !file_exists($filePath)) {
        throw new Exception('Documento no encontrado');
    }
    return ['kind' => 'text', 'content' => file_get_contents($filePath)];
}

/**
 * Genera una URL de vista previa embebible de SharePoint para un documento.
 *
 * Antes comprueba que el documento pertenezca a la cédula (entre sus 200 más recientes).
 *
 * @param string $cedula     Número de cédula.
 * @param string $documentId ID del driveItem.
 * @return array{kind:string,url:string|null} `['kind' => 'iframe', 'url' => ...]`.
 * @throws Exception Si el documento no pertenece a la cédula o Graph no genera la vista previa.
 */
function get_graph_preview($cedula, $documentId) {
    // Verifica que el documento solicitado realmente pertenezca a esta cédula antes de generar la vista previa.
    $docs = list_graph_documents($cedula, 200);
    $match = null;
    foreach ($docs as $d) {
        if ($d['id'] === $documentId) {
            $match = $d;
            break;
        }
    }
    if (!$match) throw new Exception('Documento no encontrado');

    $token = get_graph_token();
    $driveId = get_site_drive_id($token);
    [$status, $data] = graph_post("https://graph.microsoft.com/v1.0/drives/$driveId/items/$documentId/preview", $token, new stdClass());
    if ($status >= 300) throw new Exception('No se pudo generar la vista previa');

    return ['kind' => 'iframe', 'url' => $data['getUrl'] ?? null];
}

/**
 * Devuelve la vista previa de un documento con el proveedor configurado (`DOC_PROVIDER`).
 *
 * @param string $cedula     Número de cédula dueña del documento.
 * @param string $documentId Identificador del documento (nombre de archivo en mock, ID de driveItem en graph).
 * @return array<string,mixed> `{kind:'text', content}` en mock o `{kind:'iframe', url}` en graph.
 * @throws Exception Si el documento no existe, no pertenece a la cédula o falla Graph.
 */
function get_document_preview($cedula, $documentId) {
    if (DOC_PROVIDER === 'graph') {
        return get_graph_preview($cedula, $documentId);
    }
    return get_mock_preview($cedula, $documentId);
}
