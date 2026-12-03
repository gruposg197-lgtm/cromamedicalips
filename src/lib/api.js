/**
 * @file Cliente HTTP del frontend: formularios (Contacto/PQRSF) y API del Portal.
 * Los endpoints salen de VITE_CONTACTO_ENDPOINT, VITE_PQRSF_ENDPOINT y VITE_PORTAL_API;
 * sin ellos se usa el backend Node de pruebas en http://<hostname>:4310.
 */

const DEFAULT_HOST = typeof window !== 'undefined' ? window.location.hostname : 'localhost'
const DEFAULT_BASE = `http://${DEFAULT_HOST}:4310`

const CONTACTO_ENDPOINT = import.meta.env.VITE_CONTACTO_ENDPOINT || `${DEFAULT_BASE}/api/contacto`
const PQRSF_ENDPOINT = import.meta.env.VITE_PQRSF_ENDPOINT || `${DEFAULT_BASE}/api/pqrsf`
const PORTAL_BASE = import.meta.env.VITE_PORTAL_API || `${DEFAULT_BASE}/api/portal`

/**
 * Envía un POST JSON a un endpoint de formulario.
 * @param {string} url - URL absoluta o relativa del endpoint.
 * @param {Object} payload - Campos del formulario, serializados como JSON.
 * @returns {Promise<Object>} Cuerpo JSON de la respuesta.
 * @throws {Error} Si la respuesta no es 2xx; `message` es `error` del cuerpo JSON
 *   o "No se pudo enviar la solicitud".
 */
async function post(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'No se pudo enviar la solicitud')
  }
  return res.json()
}

/**
 * Envía el formulario de Contacto (POST a CONTACTO_ENDPOINT).
 * @param {Object} payload - Campos del formulario de contacto.
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link post}.
 */
export const submitContacto = (payload) => post(CONTACTO_ENDPOINT, payload)
/**
 * Radica una PQRSF (POST a PQRSF_ENDPOINT).
 * @param {Object} payload - Campos del formulario PQRSF.
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link post}.
 */
export const submitPqrsf = (payload) => post(PQRSF_ENDPOINT, payload)

/**
 * Petición genérica a la API del Portal (`PORTAL_BASE + path`).
 * @param {string} path - Ruta relativa, p. ej. "/login".
 * @param {Object} [options]
 * @param {string} [options.method='GET'] - Método HTTP.
 * @param {string} [options.token] - JWT; se envía como `Authorization: Bearer <token>`.
 * @param {Object} [options.body] - Cuerpo, serializado como JSON.
 * @returns {Promise<Object>} Cuerpo JSON de la respuesta (o `{}` si no es JSON).
 * @throws {Error} Si la respuesta no es 2xx; `message` es `error` del cuerpo JSON
 *   o "No se pudo completar la solicitud".
 */
async function portalRequest(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${PORTAL_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo completar la solicitud')
  }
  return data
}

/**
 * Inicia sesión en el Portal. POST /login.
 * @param {string} username
 * @param {string} password
 * @returns {Promise<Object>} Sesión (incluye `token`, `role`, `name`).
 * @throws {Error} Ver {@link portalRequest}.
 */
export const portalLogin = (username, password) =>
  portalRequest('/login', { method: 'POST', body: { username, password } })

/**
 * Valida el token y devuelve el usuario actual. GET /me.
 * @param {string} token - JWT de la sesión.
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest} (p. ej. token expirado).
 */
export const portalMe = (token) => portalRequest('/me', { token })

/**
 * Cambia la clave del usuario actual. POST /me/password.
 * @param {string} token - JWT de la sesión (vale también con cambio de clave pendiente).
 * @param {string} currentPassword
 * @param {string} newPassword - Mínimo 8 caracteres y distinta de la actual.
 * @returns {Promise<Object>} Sesión nueva (`token`, `role`, `name`, `mustChangePassword: false`).
 * @throws {Error} Ver {@link portalRequest}.
 */
export const portalChangePassword = (token, currentPassword, newPassword) =>
  portalRequest('/me/password', { method: 'POST', token, body: { currentPassword, newPassword } })

/**
 * Lista los usuarios del portal (admin/staff). GET /admin/users.
 * @param {string} token
 * @returns {Promise<{users: Object[]}>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminListUsers = (token) => portalRequest('/admin/users', { token })

/**
 * Crea un usuario paciente. POST /admin/users/patient.
 * @param {string} token
 * @param {{fullName: string, cedula: string, username: string, password: string}} payload
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminCreatePatient = (token, payload) =>
  portalRequest('/admin/users/patient', { method: 'POST', token, body: payload })

/**
 * Crea un usuario empresa con sus afiliados. POST /admin/users/company.
 * @param {string} token
 * @param {{companyName: string, username: string, password: string, cedulas: {cedula: string, nombre: string}[]}} payload
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminCreateCompany = (token, payload) =>
  portalRequest('/admin/users/company', { method: 'POST', token, body: payload })

/**
 * Crea un usuario de gestión (staff). POST /admin/users/staff.
 * @param {string} token
 * @param {{fullName: string, username: string, password: string}} payload
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminCreateStaff = (token, payload) =>
  portalRequest('/admin/users/staff', { method: 'POST', token, body: payload })

/**
 * Elimina un usuario. DELETE /admin/users/:id.
 * @param {string} token
 * @param {number|string} id - Id del usuario.
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminDeleteUser = (token, id) =>
  portalRequest(`/admin/users/${id}`, { method: 'DELETE', token })

/**
 * Actualiza los datos de un usuario. PUT /admin/users/:id.
 * @param {string} token
 * @param {number|string} id - Id del usuario.
 * @param {Object} payload - `{fullName, cedula}` para pacientes o `{companyName, cedulas}` para empresas.
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminUpdateUser = (token, id, payload) =>
  portalRequest(`/admin/users/${id}`, { method: 'PUT', token, body: payload })

/**
 * Restablece la contraseña de un usuario. POST /admin/users/:id/reset-password.
 * @param {string} token
 * @param {number|string} id - Id del usuario.
 * @param {string} password - Nueva contraseña.
 * @returns {Promise<Object>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const adminResetPassword = (token, id, password) =>
  portalRequest(`/admin/users/${id}/reset-password`, { method: 'POST', token, body: { password } })

/**
 * Documentos del paciente autenticado. GET /patient/documents.
 * @param {string} token
 * @returns {Promise<{documents: Object[]}>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const getPatientDocuments = (token) => portalRequest('/patient/documents', { token })

/**
 * Documentos de los afiliados de la empresa autenticada. GET /company/documents.
 * @param {string} token
 * @returns {Promise<{employees: {cedula: string, nombre: string, documents: Object[]}[]}>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const getCompanyDocuments = (token) => portalRequest('/company/documents', { token })

/**
 * Obtiene la vista previa de un documento del paciente. POST /patient/documents/preview.
 * @param {string} token
 * @param {string} documentId - Id del documento en el proveedor (mock o Graph).
 * @returns {Promise<{kind: 'iframe'|'text', url?: string, content?: string}>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const previewPatientDocument = (token, documentId) =>
  portalRequest('/patient/documents/preview', { method: 'POST', token, body: { documentId } })

/**
 * Obtiene la vista previa de un documento de un afiliado. POST /company/documents/preview.
 * @param {string} token
 * @param {string} cedula - Cédula del afiliado dueño del documento.
 * @param {string} documentId
 * @returns {Promise<{kind: 'iframe'|'text', url?: string, content?: string}>}
 * @throws {Error} Ver {@link portalRequest}.
 */
export const previewCompanyDocument = (token, cedula, documentId) =>
  portalRequest('/company/documents/preview', { method: 'POST', token, body: { cedula, documentId } })
