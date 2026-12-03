/**
 * @file Autenticación del backend de prueba local: hash scrypt de claves y JWT HS256
 * hechos a mano (expiran a las 8 h). Solo para desarrollo; producción usa backend-php/portal/auth.php.
 */
import crypto from 'node:crypto'

const JWT_SECRET = process.env.JWT_SECRET || 'croma-dev-secret-change-in-production'
const TOKEN_TTL_SECONDS = 8 * 60 * 60

function base64url(input) {
  return Buffer.from(input).toString('base64url')
}

/**
 * Genera el hash scrypt de una clave con sal aleatoria.
 * @param {string} password Clave en texto plano.
 * @returns {string} Cadena `sal:hash` en hexadecimal.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

/**
 * Verifica una clave contra el valor `sal:hash` guardado.
 * @param {string} password Clave en texto plano.
 * @param {string} stored Valor generado por `hashPassword`.
 * @returns {boolean} `true` si coincide.
 */
export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':')
  const check = crypto.scryptSync(password, salt, 64).toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(check, 'hex'))
}

/**
 * Firma un JWT HS256 agregando `exp` (ahora + 8 h).
 * @param {object} payload Datos del usuario (`id`, `role`, `name`).
 * @returns {string} Token JWT.
 */
export function signToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' }
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
  const body = { ...payload, exp }
  const headerPart = base64url(JSON.stringify(header))
  const bodyPart = base64url(JSON.stringify(body))
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${headerPart}.${bodyPart}`).digest('base64url')
  return `${headerPart}.${bodyPart}.${signature}`
}

/**
 * Valida firma y expiración de un JWT.
 * @param {string} token Token recibido.
 * @returns {object|null} Payload, o `null` si es inválido o expiró.
 */
export function verifyToken(token) {
  const [headerPart, bodyPart, signature] = token.split('.')
  if (!headerPart || !bodyPart || !signature) return null
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${headerPart}.${bodyPart}`).digest('base64url')
  if (signature !== expected) return null
  const body = JSON.parse(Buffer.from(bodyPart, 'base64url').toString('utf8'))
  if (body.exp && Math.floor(Date.now() / 1000) > body.exp) return null
  return body
}

/**
 * Middleware de Express que exige `Authorization: Bearer <token>` y, opcionalmente, un rol.
 * Responde 401/403 si falla; si pasa, deja el payload en `req.user`.
 * @param {string[]} [roles] Roles permitidos; si se omite, cualquier usuario autenticado.
 * @returns {import('express').RequestHandler}
 */
export function requireAuth(roles, { allowPendingChange = false } = {}) {
  return (req, res, next) => {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    const payload = token && verifyToken(token)
    if (!payload) {
      return res.status(401).json({ error: 'No autenticado' })
    }
    if (roles && !roles.includes(payload.role)) {
      return res.status(403).json({ error: 'No autorizado' })
    }
    if (payload.mcp && !allowPendingChange) {
      return res.status(403).json({ error: 'Debes cambiar tu clave', mustChangePassword: true })
    }
    req.user = payload
    next()
  }
}
