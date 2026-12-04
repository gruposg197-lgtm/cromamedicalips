/**
 * @file Portal de pacientes, empresas, gestión (staff) y administración.
 * La sesión (JWT + rol) se guarda en localStorage y se valida con /me al cargar;
 * según `role` se muestra el dashboard correspondiente.
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from '../components/Logo'
import { IconCheck, IconCloud, IconDownload, IconEdit, IconEye, IconKey, IconUser, IconUsers } from '../components/icons'
import {
  portalLogin,
  portalMe,
  portalChangePassword,
  adminListUsers,
  adminCreatePatient,
  adminCreateCompany,
  adminCreateStaff,
  adminDeleteUser,
  adminUpdateUser,
  adminResetPassword,
  getPatientDocuments,
  getCompanyDocuments,
  previewPatientDocument,
  previewCompanyDocument,
} from '../lib/api'

const SESSION_KEY = 'croma_portal_session'

/**
 * Devuelve la URL solo si su esquema es http/https; en cualquier otro caso (javascript:,
 * data:, etc.) devuelve null. Evita ejecución de script vía src de iframe o href.
 * @param {string} [url]
 * @returns {string|null}
 */
function safeHttpUrl(url) {
  if (typeof url !== 'string') return null
  try {
    const parsed = new URL(url, window.location.origin)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

/**
 * Lee la sesión guardada en localStorage.
 * @returns {{token: string, role: string, name: string}|null} `null` si no hay sesión o el almacenamiento falla.
 */
function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/**
 * Guarda la sesión en localStorage, o la borra si `session` es falsy.
 * @param {{token: string, role: string, name: string}|null} session
 * @returns {void}
 */
function saveSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // almacenamiento no disponible, la sesión no persiste entre recargas
  }
}

/**
 * Página del portal: valida la sesión guardada y enruta por rol
 * (admin, staff, company; cualquier otro rol se trata como paciente).
 * @returns {JSX.Element}
 */
export default function Portal() {
  const [session, setSession] = useState(() => loadSession())
  const [checking, setChecking] = useState(() => !!loadSession())

  useEffect(() => {
    const stored = loadSession()
    if (!stored) return
    portalMe(stored.token)
      .then((me) => {
        // El servidor manda: si la clave sigue pendiente de cambio, se fuerza la pantalla de cambio.
        if (!!me.mustChangePassword !== !!stored.mustChangePassword) {
          const updated = { ...stored, mustChangePassword: !!me.mustChangePassword }
          setSession(updated)
          saveSession(updated)
        }
      })
      .catch(() => {
        setSession(null)
        saveSession(null)
      })
      .finally(() => setChecking(false))
  }, [])

  function handleLogin(newSession) {
    setSession(newSession)
    saveSession(newSession)
  }

  function handleLogout() {
    setSession(null)
    saveSession(null)
  }

  if (session && checking) {
    return (
      <div className="container" style={{ paddingTop: 140, paddingBottom: 140, textAlign: 'center', color: 'var(--text-muted)' }}>
        Verificando sesión…
      </div>
    )
  }

  if (!session) {
    return <Login onLogin={handleLogin} />
  }

  if (session.mustChangePassword) {
    return <ChangePassword session={session} onChanged={handleLogin} onLogout={handleLogout} />
  }

  if (session.role === 'admin') return <AdminDashboard session={session} onLogout={handleLogout} onSessionChange={handleLogin} />
  if (session.role === 'staff') return <StaffDashboard session={session} onLogout={handleLogout} onSessionChange={handleLogin} />
  if (session.role === 'company') return <CompanyDashboard session={session} onLogout={handleLogout} onSessionChange={handleLogin} />
  return <PatientDashboard session={session} onLogout={handleLogout} onSessionChange={handleLogin} />
}

/**
 * Formulario de inicio de sesión.
 * @param {Object} props
 * @param {(session: Object) => void} props.onLogin - Recibe la sesión devuelta por portalLogin.
 * @returns {JSX.Element}
 */
function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await portalLogin(username, password)
      onLogin(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="container portal-login">
      <div className="portal-login-copy">
        <span className="eyebrow">Portal de pacientes</span>
        <h1>
          Tu salud,
          <br />
          en un solo lugar
        </h1>
        <p>Accede a tu historia clínica, resultados de laboratorio, citas y tratamiento de forma segura.</p>
        <ul className="portal-login-checks">
          <li><IconCheck size={18} />Resultados y órdenes médicas</li>
          <li><IconCheck size={18} />Agenda y recordatorios de citas</li>
          <li><IconCheck size={18} />Seguimiento de tu tratamiento</li>
        </ul>
      </div>

      <div className="login-card">
        <div className="login-card-head">
          <LogoMark size={26} />
          <h2>Ingreso seguro</h2>
        </div>

        <div className="onedrive-note">
          <IconCloud />
          <span>
            Tus documentos se sincronizan de forma segura desde <b>OneDrive</b>.
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="doc-number">Usuario</label>
            <input
              id="doc-number"
              placeholder="Documento, usuario o NIT asignado"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="login-field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <div style={{ color: '#b42318', fontSize: 13.5, marginTop: 10 }}>{error}</div>
          )}
          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
        <div className="login-footnote">
          ¿Primera vez?{' '}
          <Link to="/contacto">
            <span>Solicita tu acceso</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

/**
 * Cambio de clave obligatorio: se muestra tras ingresar con una clave temporal
 * (asignada o restablecida por el administrador) y bloquea el resto del portal hasta cambiarla.
 * @param {Object} props
 * @param {{token: string, name: string}} props.session - Sesión con `mustChangePassword: true`.
 * @param {(session: Object) => void} props.onChanged - Recibe la sesión nueva (ya sin cambio pendiente).
 * @param {() => void} props.onLogout
 * @returns {JSX.Element}
 */
function ChangePassword({ session, onChanged, onLogout }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (next.length < 8) return setError('La nueva clave debe tener al menos 8 caracteres.')
    if (next !== confirm) return setError('La confirmación no coincide con la nueva clave.')
    if (next === current) return setError('La nueva clave debe ser distinta de la actual.')
    setLoading(true)
    try {
      const data = await portalChangePassword(session.token, current, next)
      onChanged(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="container portal-login">
      <div className="portal-login-copy">
        <span className="eyebrow">Seguridad de tu cuenta</span>
        <h1>Cambia tu clave</h1>
        <p>
          Hola, {session.name}. Ingresaste con una clave temporal. Antes de continuar, define una clave
          personal que solo tú conozcas.
        </p>
        <ul className="portal-login-checks">
          <li><IconCheck size={18} />Mínimo 8 caracteres</li>
          <li><IconCheck size={18} />Distinta de la clave temporal</li>
        </ul>
      </div>

      <div className="login-card">
        <div className="login-card-head">
          <IconKey />
          <h2>Nueva clave</h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="current-password">Clave actual (temporal)</label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
            />
          </div>
          <div className="login-field">
            <label htmlFor="new-password">Nueva clave</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
            />
          </div>
          <div className="login-field">
            <label htmlFor="confirm-password">Confirma la nueva clave</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
          {error && (
            <div role="alert" style={{ color: '#b42318', fontSize: 13.5, marginTop: 10 }}>{error}</div>
          )}
          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? 'Guardando…' : 'Guardar y continuar'}
          </button>
        </form>
        <div className="login-footnote">
          <button
            type="button"
            onClick={onLogout}
            style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </section>
  )
}

// Nomenclatura oficial de documentos según INS-FIN-011-V01 "Instructivo de carpetas para facturar".
// Códigos compuestos documentados (sin guion): HC + disciplina, EV + disciplina, CCC.
const COMPOUND_SERVICE_LABELS = {
  HCPS: 'Historia clínica de psicología',
  HCFS: 'Historia clínica de fisiatría',
  HCML: 'Historia clínica de medicina laboral',
  // HCOT no está en el instructivo oficial; se infiere del mismo patrón HC + disciplina.
  HCOT: 'Historia clínica de ortopedia',
  EVTF: 'Evolución de terapia física',
  EVTO: 'Evolución de terapia ocupacional',
  CCC: 'Certificado de cierre de caso',
}

// Nombres de disciplina/servicio (campo "SERVICIO" del instructivo).
// OT (Ortopedia) no está documentado oficialmente; se infiere de los archivos reales.
const SERVICE_NOUNS = {
  PS: 'Psicología',
  FS: 'Fisiatría',
  ML: 'Medicina laboral',
  TF: 'Terapia física',
  TO: 'Terapia ocupacional',
  VDO: 'Evaluación de desempeño ocupacional',
  CR: 'Carta de recomendaciones',
  JM: 'Junta médica',
  RX: 'Imágenes diagnósticas',
  EX: 'Exámenes',
  OT: 'Ortopedia',
}

const AS_SERVICE_PHRASES = {
  PS: 'Asistencia a psicología',
  FS: 'Asistencia a fisiatría',
  ML: 'Asistencia a medicina laboral',
  TF: 'Asistencia a terapia física',
  TO: 'Asistencia a terapia ocupacional',
  VDO: 'Asistencia a evaluación de desempeño ocupacional',
  CR: 'Asistencia a entrega de carta de recomendaciones',
  OT: 'Asistencia a ortopedia',
}

/**
 * Deriva un nombre legible del servicio a partir del nombre de archivo, según la
 * nomenclatura de INS-FIN-011 (códigos HC*, EV*, AS, AUT, VDO, CR, etc.). Si el archivo
 * no sigue un código conocido, limpia fecha, nombre del paciente y cédula del nombre.
 * @param {string} rawName - Nombre del archivo, con extensión.
 * @param {string} [patientName] - Nombre del paciente, para quitarlo del nombre literal.
 * @returns {string}
 */
function deriveServiceLabel(rawName, patientName) {
  const noExt = rawName.replace(/\.[^./]+$/, '')
  const upper = noExt.toUpperCase()

  const compoundCode = Object.keys(COMPOUND_SERVICE_LABELS).find((code) => upper.startsWith(code))
  if (compoundCode) return COMPOUND_SERVICE_LABELS[compoundCode]

  const tokens = upper.split(/[^A-Z0-9]+/).filter(Boolean)
  const prefix = tokens[0]

  if (prefix === 'VDO') return 'Evaluación de desempeño ocupacional'
  if (prefix === 'CR') return 'Carta de recomendaciones'
  if (prefix === 'ACJ') return 'Acta de junta médica'
  if (prefix === 'COT') return 'Cotización'
  if (prefix === 'FAC') return 'Factura'

  if (prefix === 'AS') {
    const serviceToken = tokens.slice(1).find((t) => AS_SERVICE_PHRASES[t])
    return serviceToken ? AS_SERVICE_PHRASES[serviceToken] : 'Asistencia'
  }

  if (prefix === 'AUT') {
    const serviceToken = tokens.slice(1).find((t) => SERVICE_NOUNS[t])
    return serviceToken ? `Autorización — ${SERVICE_NOUNS[serviceToken]}` : 'Autorización del asegurador'
  }

  if (prefix === 'HC') return 'Historia clínica'
  if (prefix === 'EV') return 'Evolución'

  // Documentos ya nombrados de forma literal (no siguen el código abreviado): se limpia
  // la fecha, el nombre del paciente y la cédula, dejando el resto del nombre tal cual.
  let label = noExt
  label = label.replace(/\b\d{1,2}-\d{1,2}-\d{4}\b/g, ' ')
  if (patientName) {
    const words = patientName.split(/\s+/).filter((w) => w.length > 2)
    for (const w of words) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      label = label.replace(new RegExp(`\\b${escaped}\\b`, 'ig'), ' ')
    }
  }
  label = label.replace(/\b\d{6,}\b/g, ' ')
  label = label.replace(/[-_]+/g, ' ').replace(/\s{2,}/g, ' ').trim()
  return label || noExt
}

/**
 * Tabla de documentos con servicio, archivo, fecha, médico y acciones (vista previa/descarga).
 * @param {Object} props
 * @param {Object[]|null} props.documents - `null` mientras carga.
 * @param {string} [props.error] - Mensaje de error; si existe, se muestra en lugar de la tabla.
 * @param {string} props.emptyText - Texto cuando no hay documentos.
 * @param {(doc: Object) => void} [props.onPreview] - Si se omite, no se muestra el botón de vista previa.
 * @param {string} [props.patientName] - Se pasa a {@link deriveServiceLabel}.
 * @returns {JSX.Element}
 */
function DocumentList({ documents, error, emptyText, onPreview, patientName }) {
  if (error) {
    return <div style={{ color: '#b42318', fontSize: 13.5, marginTop: 16 }}>{error}</div>
  }
  if (documents === null) {
    return <div style={{ fontSize: 13.5, color: 'var(--text-faint)', marginTop: 16 }}>Cargando…</div>
  }
  if (documents.length === 0) {
    return <div style={{ fontSize: 13.5, color: 'var(--text-faint)', marginTop: 16 }}>{emptyText}</div>
  }

  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>Servicio prestado</th>
            <th>Archivo</th>
            <th>Fecha</th>
            <th>Médico</th>
            <th aria-label="Acciones" />
          </tr>
        </thead>
        <tbody>
          {documents.map((d) => {
            const label = deriveServiceLabel(d.name, patientName)
            const date = new Date(d.modifiedAt).toLocaleDateString('es-CO', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
            return (
              <tr key={d.id || d.name}>
                <td className="docs-table-name" data-label="Servicio prestado">
                  {label}
                </td>
                <td className="docs-table-file" data-label="Archivo">
                  {d.name}
                </td>
                <td className="docs-table-date" data-label="Fecha">
                  {date}
                </td>
                <td className="docs-table-doctor" data-label="Médico">
                  {d.medico || '—'}
                </td>
                <td className="docs-table-actions" data-label="Acciones">
                  {onPreview && d.id && (
                    <button
                      type="button"
                      className="doc-download"
                      title="Vista previa"
                      onClick={() => onPreview(d)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      <IconEye size={18} />
                    </button>
                  )}
                  {safeHttpUrl(d.downloadUrl || d.viewUrl) ? (
                    <a
                      className="doc-download"
                      href={safeHttpUrl(d.downloadUrl || d.viewUrl)}
                      title={d.downloadUrl ? 'Descargar' : 'Ver documento'}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <IconDownload size={18} />
                    </a>
                  ) : (
                    <span className="doc-download" title="Documento disponible">
                      <IconDownload size={18} />
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Ejecuta `onClose` al presionar Escape mientras el componente esté montado.
 * @param {() => void} onClose
 * @returns {void}
 */
function useEscapeToClose(onClose) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
}

/**
 * Modal de vista previa de un documento (iframe o texto plano).
 * @param {Object} props
 * @param {{name: string, loading?: boolean, error?: string, kind?: 'iframe'|'text', url?: string, content?: string}|null} props.state
 *   Estado de la vista previa; `null` oculta el modal.
 * @param {() => void} props.onClose
 * @returns {JSX.Element|null}
 */
function PreviewModal({ state, onClose }) {
  useEscapeToClose(onClose)
  if (!state) return null
  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="preview-dialog-head">
          <span>{state.name}</span>
          <button type="button" onClick={onClose} aria-label="Cerrar vista previa">
            ✕
          </button>
        </div>
        <div className="preview-dialog-body">
          {state.loading && <div className="preview-loading">Cargando vista previa…</div>}
          {state.error && <div className="preview-error">{state.error}</div>}
          {state.kind === 'iframe' && safeHttpUrl(state.url) && <iframe src={safeHttpUrl(state.url)} title={state.name} />}
          {state.kind === 'text' && <pre className="preview-text">{state.content}</pre>}
        </div>
      </div>
    </div>
  )
}

/**
 * Encabezado común de los dashboards con identidad del usuario y botón de cerrar sesión.
 * @param {Object} props
 * @param {string} props.label - Rótulo sobre el nombre (p. ej. "Empresa").
 * @param {string} props.name
 * @param {React.ReactNode} props.avatar - Iniciales o ícono.
 * @param {() => void} props.onLogout
 * @returns {JSX.Element}
 */
function DashboardHeader({ label, name, avatar, onLogout, session, onSessionChange }) {
  const [changingPassword, setChangingPassword] = useState(false)
  return (
    <div className="welcome-bar">
      <div className="welcome-identity">
        <div className="avatar">{avatar}</div>
        <div>
          <div className="welcome-label">{label}</div>
          <div className="welcome-name">{name}</div>
        </div>
      </div>
      <div className="welcome-actions">
        <div className="onedrive-chip">
          <IconCloud />
          <span>Documentos sincronizados</span>
        </div>
        <button type="button" className="logout-btn" onClick={() => setChangingPassword(true)}>
          <IconKey size={15} /> Cambiar clave
        </button>
        <button type="button" className="logout-btn" onClick={onLogout}>
          Cerrar sesión
        </button>
      </div>
      {changingPassword && (
        <ChangeOwnPasswordModal
          session={session}
          onClose={() => setChangingPassword(false)}
          onChanged={onSessionChange}
        />
      )}
    </div>
  )
}

/**
 * Modal para que el usuario conectado cambie su propia clave (POST /me/password).
 * Al guardar, reemplaza la sesión por la nueva (token renovado).
 * @param {Object} props
 * @param {{token: string}} props.session
 * @param {() => void} props.onClose
 * @param {(session: Object) => void} props.onChanged - Recibe la sesión nueva.
 * @returns {JSX.Element}
 */
function ChangeOwnPasswordModal({ session, onClose, onChanged }) {
  useEscapeToClose(onClose)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (next.length < 8) return setError('La nueva clave debe tener al menos 8 caracteres.')
    if (next !== confirm) return setError('La confirmación no coincide con la nueva clave.')
    if (next === current) return setError('La nueva clave debe ser distinta de la actual.')
    setStatus('sending')
    try {
      const data = await portalChangePassword(session.token, current, next)
      onChanged({ ...session, ...data })
      setStatus('sent')
    } catch (err) {
      setStatus('idle')
      setError(err.message)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-dialog-head">
          <h3>Cambiar clave</h3>
          <button type="button" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        {status === 'sent' ? (
          <div className="alert-success" style={{ fontSize: 13.5, color: '#1e7a4d' }}>
            Tu clave se cambió correctamente.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="own-current-password">Clave actual</label>
              <input
                id="own-current-password"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
              />
            </div>
            <div className="form-field" style={{ marginTop: 16 }}>
              <label htmlFor="own-new-password">Nueva clave</label>
              <input
                id="own-new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                placeholder="Mínimo 8 caracteres"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                required
              />
            </div>
            <div className="form-field" style={{ marginTop: 16 }}>
              <label htmlFor="own-confirm-password">Confirma la nueva clave</label>
              <input
                id="own-confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="form-submit" style={{ marginTop: 18 }} disabled={status === 'sending'}>
              {status === 'sending' ? 'Guardando…' : 'Guardar nueva clave'}
            </button>
            {error && (
              <div role="alert" style={{ marginTop: 14, fontSize: 13, color: '#b42318' }}>{error}</div>
            )}
          </form>
        )}
      </div>
    </div>
  )
}

/**
 * Dashboard del paciente: lista y vista previa de sus documentos.
 * @param {Object} props
 * @param {{token: string, role: string, name: string}} props.session
 * @param {() => void} props.onLogout
 * @returns {JSX.Element}
 */
function PatientDashboard({ session, onLogout, onSessionChange }) {
  const [documents, setDocuments] = useState(null)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    getPatientDocuments(session.token)
      .then((data) => setDocuments(data.documents))
      .catch((err) => setError(err.message))
  }, [session.token])

  async function handlePreview(doc) {
    setPreview({ name: doc.name, loading: true })
    try {
      const data = await previewPatientDocument(session.token, doc.id)
      setPreview({ name: doc.name, loading: false, ...data })
    } catch (err) {
      setPreview({ name: doc.name, loading: false, error: err.message })
    }
  }

  const initials = session.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

  return (
    <div className="container dashboard-wrap">
      <DashboardHeader label="Bienvenido(a)" name={session.name} avatar={initials} onLogout={onLogout} session={session} onSessionChange={onSessionChange} />

      <div className="panel-card" style={{ marginTop: 24 }}>
        <div className="panel-head">
          <div className="panel-head-left">
            <IconCloud size={22} />
            <h3>Últimos conceptos médicos</h3>
          </div>
        </div>
        <div className="panel-sub">
          Sincronizados desde la carpeta documental de <b>Croma Medical IPS</b>
        </div>
        <DocumentList
          documents={documents}
          error={error}
          emptyText="Todavía no tienes conceptos médicos cargados."
          onPreview={handlePreview}
          patientName={session.name}
        />
      </div>
      <PreviewModal state={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

/**
 * Dashboard de empresa: documentos agrupados por afiliado (cédula).
 * @param {Object} props
 * @param {{token: string, role: string, name: string}} props.session
 * @param {() => void} props.onLogout
 * @returns {JSX.Element}
 */
function CompanyDashboard({ session, onLogout, onSessionChange }) {
  const [employees, setEmployees] = useState(null)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    getCompanyDocuments(session.token)
      .then((data) => setEmployees(data.employees))
      .catch((err) => setError(err.message))
  }, [session.token])

  async function handlePreview(cedula, doc) {
    setPreview({ name: doc.name, loading: true })
    try {
      const data = await previewCompanyDocument(session.token, cedula, doc.id)
      setPreview({ name: doc.name, loading: false, ...data })
    } catch (err) {
      setPreview({ name: doc.name, loading: false, error: err.message })
    }
  }

  return (
    <div className="container dashboard-wrap">
      <DashboardHeader label="Empresa" name={session.name} avatar={<IconUsers size={18} color="#fff" />} onLogout={onLogout} session={session} onSessionChange={onSessionChange} />

      {error && <div style={{ color: '#b42318', fontSize: 13.5, marginTop: 20 }}>{error}</div>}
      {employees === null && !error && (
        <div style={{ color: 'var(--text-faint)', marginTop: 20 }}>Cargando…</div>
      )}
      {employees && employees.length === 0 && (
        <div className="panel-card" style={{ marginTop: 24 }}>
          No hay afiliados asociados a esta cuenta todavía.
        </div>
      )}

      <div style={{ display: 'grid', gap: 20, marginTop: 24 }}>
        {employees &&
          employees.map((emp) => (
            <div className="panel-card" key={emp.cedula}>
              <div className="panel-head">
                <div className="panel-head-left">
                  <IconUser size={20} />
                  <h3>{emp.nombre}</h3>
                </div>
                <span className="panel-meta">C.C. {emp.cedula}</span>
              </div>
              <DocumentList
                documents={emp.documents}
                emptyText="Sin conceptos médicos cargados todavía."
                onPreview={(doc) => handlePreview(emp.cedula, doc)}
                patientName={emp.nombre}
              />
            </div>
          ))}
      </div>
      <PreviewModal state={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

/**
 * Lista de usuarios del portal; cada acción se muestra solo si se pasa su callback.
 * @param {Object} props
 * @param {Object[]|null} props.users - `null` mientras carga.
 * @param {string} [props.error]
 * @param {(user: Object) => void} [props.onEdit] - No aplica a usuarios staff.
 * @param {(id: number) => void} [props.onDelete]
 * @param {(user: Object) => void} [props.onReset]
 * @returns {JSX.Element}
 */
function UsersList({ users, error, onEdit, onDelete, onReset }) {
  if (error) return <div style={{ color: '#b42318', fontSize: 13.5, marginTop: 12 }}>{error}</div>
  if (users === null) {
    return <div style={{ color: 'var(--text-faint)', fontSize: 13.5, marginTop: 12 }}>Cargando…</div>
  }
  if (users.length === 0) {
    return (
      <div style={{ color: 'var(--text-faint)', fontSize: 13.5, marginTop: 12 }}>
        Aún no hay pacientes ni empresas registrados.
      </div>
    )
  }
  return (
    <div className="row-list">
      {users.map((u) => (
        <div className="doc-row" key={u.id}>
          <div
            className="doc-icon"
            style={{ background: u.role === 'company' ? '#1d5fbf' : u.role === 'staff' ? '#7a5af5' : '#1d289c' }}
          >
            {u.role === 'company' ? 'EMP' : u.role === 'staff' ? 'GES' : 'PAC'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="doc-name">
              {u.full_name} <span style={{ fontWeight: 400, color: 'var(--text-faint)' }}>· {u.username}</span>
            </div>
            <div className="doc-meta">
              {u.role === 'company'
                ? `${u.cedulas.length} afiliado(s): ${u.cedulas.map((c) => c.cedula).join(', ') || '—'}`
                : u.role === 'staff'
                  ? 'Usuario de gestión (crea pacientes y empresas)'
                  : `C.C. ${u.cedula}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 14, flex: 'none' }}>
            {onEdit && u.role !== 'staff' && (
              <button
                type="button"
                className="doc-download"
                title="Editar usuario"
                onClick={() => onEdit(u)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <IconEdit size={18} />
              </button>
            )}
            {onReset && (
              <button
                type="button"
                className="doc-download"
                title="Restablecer contraseña"
                onClick={() => onReset(u)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <IconKey size={18} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="doc-download"
                title="Eliminar usuario"
                onClick={() => onDelete(u.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Dashboard de gestión: crea y edita pacientes y empresas (sin eliminar ni restablecer contraseñas).
 * @param {Object} props
 * @param {{token: string, role: string, name: string}} props.session
 * @param {() => void} props.onLogout
 * @returns {JSX.Element}
 */
function StaffDashboard({ session, onLogout, onSessionChange }) {
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [editingUser, setEditingUser] = useState(null)

  useEffect(() => {
    adminListUsers(session.token)
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message))
  }, [session.token, refreshKey])

  function refresh() {
    setRefreshKey((k) => k + 1)
  }

  return (
    <div className="container dashboard-wrap">
      <DashboardHeader label="Gestión de usuarios" name={session.name} avatar="GE" onLogout={onLogout} session={session} onSessionChange={onSessionChange} />

      <div className="panel-card" style={{ marginTop: 24 }}>
        <div className="panel-head">
          <h3>Usuarios del portal</h3>
        </div>
        <UsersList users={users} error={error} onEdit={setEditingUser} />
      </div>

      <div className="panels-grid" style={{ marginTop: 20 }}>
        <CreatePatientForm token={session.token} onCreated={refresh} />
        <CreateCompanyForm token={session.token} onCreated={refresh} />
      </div>

      {editingUser && (
        <EditUserModal
          token={session.token}
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={() => {
            setEditingUser(null)
            refresh()
          }}
        />
      )}
    </div>
  )
}

/**
 * Dashboard de administrador: gestión completa de usuarios (crear, editar, eliminar,
 * restablecer contraseña), incluidos usuarios staff.
 * @param {Object} props
 * @param {{token: string, role: string, name: string}} props.session
 * @param {() => void} props.onLogout
 * @returns {JSX.Element}
 */
function AdminDashboard({ session, onLogout, onSessionChange }) {
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [editingUser, setEditingUser] = useState(null)
  const [resettingUser, setResettingUser] = useState(null)

  useEffect(() => {
    adminListUsers(session.token)
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message))
  }, [session.token, refreshKey])

  function refresh() {
    setRefreshKey((k) => k + 1)
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Eliminar este usuario del portal?')) return
    try {
      await adminDeleteUser(session.token, id)
      refresh()
    } catch (err) {
      window.alert(err.message)
    }
  }

  return (
    <div className="container dashboard-wrap">
      <DashboardHeader label="Administrador" name={session.name} avatar="AD" onLogout={onLogout} session={session} onSessionChange={onSessionChange} />

      <div className="panel-card" style={{ marginTop: 24 }}>
        <div className="panel-head">
          <h3>Usuarios del portal</h3>
        </div>
        <UsersList
          users={users}
          error={error}
          onEdit={setEditingUser}
          onReset={setResettingUser}
          onDelete={handleDelete}
        />
      </div>

      <div className="panels-grid" style={{ marginTop: 20 }}>
        <CreatePatientForm token={session.token} onCreated={refresh} />
        <CreateCompanyForm token={session.token} onCreated={refresh} />
        <CreateStaffForm token={session.token} onCreated={refresh} />
      </div>

      {editingUser && (
        <EditUserModal
          token={session.token}
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={() => {
            setEditingUser(null)
            refresh()
          }}
        />
      )}

      {resettingUser && (
        <ResetPasswordModal
          token={session.token}
          user={resettingUser}
          onClose={() => setResettingUser(null)}
        />
      )}
    </div>
  )
}

/**
 * Formulario para crear un paciente (fullName, cedula, username, password).
 * @param {Object} props
 * @param {string} props.token - JWT del admin/staff.
 * @param {() => void} props.onCreated - Se llama tras crear con éxito (refresca la lista).
 * @returns {JSX.Element}
 */
function CreatePatientForm({ token, onCreated }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.target
    const payload = Object.fromEntries(new FormData(form).entries())
    setStatus('sending')
    setError('')
    try {
      await adminCreatePatient(token, payload)
      setStatus('sent')
      form.reset()
      onCreated()
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  return (
    <div className="contact-form-card">
      <h2>Crear usuario paciente</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-field full">
            <label htmlFor="p-fullName">Nombre completo</label>
            <input id="p-fullName" name="fullName" placeholder="Nombre y apellidos" required />
          </div>
          <div className="form-field">
            <label htmlFor="p-cedula">Documento (cédula)</label>
            <input id="p-cedula" name="cedula" placeholder="Debe coincidir con la carpeta en SGD" required />
          </div>
          <div className="form-field">
            <label htmlFor="p-username">Usuario de acceso</label>
            <input id="p-username" name="username" placeholder="usuario" required />
          </div>
          <div className="form-field full">
            <label htmlFor="p-password">Contraseña</label>
            <input id="p-password" name="password" type="password" placeholder="••••••••" required />
          </div>
        </div>
        <button type="submit" className="form-submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Creando…' : 'Crear paciente'}
        </button>
        {status === 'sent' && (
          <div className="alert-success" style={{ marginTop: 14, fontSize: 13, color: '#1e7a4d' }}>
            Usuario creado correctamente.
          </div>
        )}
        {status === 'error' && (
          <div style={{ marginTop: 14, fontSize: 13, color: '#b42318' }}>{error}</div>
        )}
      </form>
    </div>
  )
}

/**
 * Formulario para crear una empresa con una lista dinámica de afiliados (cédula + nombre).
 * Las filas sin cédula se descartan al enviar.
 * @param {Object} props
 * @param {string} props.token - JWT del admin/staff.
 * @param {() => void} props.onCreated
 * @returns {JSX.Element}
 */
function CreateCompanyForm({ token, onCreated }) {
  const [rows, setRows] = useState([{ cedula: '', nombre: '' }])
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  function updateRow(i, field, value) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)))
  }
  function addRow() {
    setRows((prev) => [...prev, { cedula: '', nombre: '' }])
  }
  function removeRow(i) {
    setRows((prev) => prev.filter((_, idx) => idx !== i))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.target
    const base = Object.fromEntries(new FormData(form).entries())
    const cedulas = rows.filter((r) => r.cedula.trim())
    setStatus('sending')
    setError('')
    try {
      await adminCreateCompany(token, { ...base, cedulas })
      setStatus('sent')
      form.reset()
      setRows([{ cedula: '', nombre: '' }])
      onCreated()
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  const rowInputStyle = {
    flex: 1,
    border: '1.5px solid var(--border-strong)',
    borderRadius: 11,
    padding: '10px 12px',
    fontSize: 13.5,
    fontFamily: 'inherit',
  }

  return (
    <div className="contact-form-card">
      <h2>Crear usuario empresa</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-field full">
            <label htmlFor="c-companyName">Nombre de la empresa</label>
            <input id="c-companyName" name="companyName" placeholder="Razón social" required />
          </div>
          <div className="form-field">
            <label htmlFor="c-username">Usuario de acceso</label>
            <input id="c-username" name="username" placeholder="usuario" required />
          </div>
          <div className="form-field">
            <label htmlFor="c-password">Contraseña</label>
            <input id="c-password" name="password" type="password" placeholder="••••••••" required />
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-faint)' }}>
            Empleados / afiliados (la cédula debe coincidir con la carpeta en SGD)
          </label>
          {rows.map((row, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                placeholder="Cédula"
                value={row.cedula}
                onChange={(e) => updateRow(i, 'cedula', e.target.value)}
                style={rowInputStyle}
              />
              <input
                placeholder="Nombre"
                value={row.nombre}
                onChange={(e) => updateRow(i, 'nombre', e.target.value)}
                style={rowInputStyle}
              />
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  style={{ background: 'none', border: 'none', color: '#b42318', cursor: 'pointer', fontSize: 15 }}
                  title="Quitar afiliado"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addRow}
            style={{
              marginTop: 10,
              fontSize: 13,
              color: 'var(--accent)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              padding: 0,
            }}
          >
            + Agregar afiliado
          </button>
        </div>

        <button type="submit" className="form-submit" style={{ marginTop: 22 }} disabled={status === 'sending'}>
          {status === 'sending' ? 'Creando…' : 'Crear empresa'}
        </button>
        {status === 'sent' && (
          <div className="alert-success" style={{ marginTop: 14, fontSize: 13, color: '#1e7a4d' }}>
            Empresa creada correctamente.
          </div>
        )}
        {status === 'error' && (
          <div style={{ marginTop: 14, fontSize: 13, color: '#b42318' }}>{error}</div>
        )}
      </form>
    </div>
  )
}

/**
 * Formulario para crear un usuario de gestión (solo admin).
 * @param {Object} props
 * @param {string} props.token - JWT del admin.
 * @param {() => void} props.onCreated
 * @returns {JSX.Element}
 */
function CreateStaffForm({ token, onCreated }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.target
    const payload = Object.fromEntries(new FormData(form).entries())
    setStatus('sending')
    setError('')
    try {
      await adminCreateStaff(token, payload)
      setStatus('sent')
      form.reset()
      onCreated()
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  return (
    <div className="contact-form-card">
      <h2>Crear usuario de gestión</h2>
      <p style={{ fontSize: 13, color: 'var(--text-faint)', marginTop: -8, marginBottom: 16 }}>
        Solo puede crear pacientes y empresas, sin ver ni administrar otros usuarios.
      </p>
      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-field full">
            <label htmlFor="s-fullName">Nombre completo</label>
            <input id="s-fullName" name="fullName" placeholder="Nombre y apellidos" required />
          </div>
          <div className="form-field">
            <label htmlFor="s-username">Usuario de acceso</label>
            <input id="s-username" name="username" placeholder="usuario" required />
          </div>
          <div className="form-field">
            <label htmlFor="s-password">Contraseña</label>
            <input id="s-password" name="password" type="password" placeholder="••••••••" required />
          </div>
        </div>
        <button type="submit" className="form-submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Creando…' : 'Crear usuario de gestión'}
        </button>
        {status === 'sent' && (
          <div className="alert-success" style={{ marginTop: 14, fontSize: 13, color: '#1e7a4d' }}>
            Usuario creado correctamente.
          </div>
        )}
        {status === 'error' && (
          <div style={{ marginTop: 14, fontSize: 13, color: '#b42318' }}>{error}</div>
        )}
      </form>
    </div>
  )
}

/**
 * Modal para editar un paciente (nombre, cédula) o una empresa (razón social, afiliados).
 * @param {Object} props
 * @param {string} props.token
 * @param {{id: number, role: string, full_name: string, cedula?: string, cedulas?: {cedula: string, nombre: string}[]}} props.user
 * @param {() => void} props.onClose
 * @param {() => void} props.onSaved - Se llama tras guardar con éxito.
 * @returns {JSX.Element}
 */
function EditUserModal({ token, user, onClose, onSaved }) {
  useEscapeToClose(onClose)
  const isCompany = user.role === 'company'
  const [fullName, setFullName] = useState(user.full_name)
  const [cedula, setCedula] = useState(user.cedula || '')
  const [rows, setRows] = useState(
    isCompany && user.cedulas && user.cedulas.length > 0
      ? user.cedulas.map((c) => ({ cedula: c.cedula, nombre: c.nombre }))
      : [{ cedula: '', nombre: '' }]
  )
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  function updateRow(i, field, value) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)))
  }
  function addRow() {
    setRows((prev) => [...prev, { cedula: '', nombre: '' }])
  }
  function removeRow(i) {
    setRows((prev) => prev.filter((_, idx) => idx !== i))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      if (isCompany) {
        const cedulas = rows.filter((r) => r.cedula.trim())
        await adminUpdateUser(token, user.id, { companyName: fullName, cedulas })
      } else {
        await adminUpdateUser(token, user.id, { fullName, cedula })
      }
      onSaved()
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  const rowInputStyle = {
    flex: 1,
    border: '1.5px solid var(--border-strong)',
    borderRadius: 11,
    padding: '10px 12px',
    fontSize: 13.5,
    fontFamily: 'inherit',
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-dialog-head">
          <h3>Editar {isCompany ? 'empresa' : 'paciente'}</h3>
          <button type="button" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="edit-fullName">{isCompany ? 'Nombre de la empresa' : 'Nombre completo'}</label>
            <input id="edit-fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>

          {!isCompany && (
            <div className="form-field" style={{ marginTop: 16 }}>
              <label htmlFor="edit-cedula">Documento (cédula)</label>
              <input id="edit-cedula" value={cedula} onChange={(e) => setCedula(e.target.value)} required />
            </div>
          )}

          {isCompany && (
            <div style={{ marginTop: 20 }}>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-faint)' }}>
                Empleados / afiliados
              </label>
              {rows.map((row, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input
                    placeholder="Cédula"
                    value={row.cedula}
                    onChange={(e) => updateRow(i, 'cedula', e.target.value)}
                    style={rowInputStyle}
                  />
                  <input
                    placeholder="Nombre"
                    value={row.nombre}
                    onChange={(e) => updateRow(i, 'nombre', e.target.value)}
                    style={rowInputStyle}
                  />
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      style={{ background: 'none', border: 'none', color: '#b42318', cursor: 'pointer', fontSize: 15 }}
                      title="Quitar afiliado"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addRow}
                style={{
                  marginTop: 10,
                  fontSize: 13,
                  color: 'var(--accent)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  padding: 0,
                }}
              >
                + Agregar afiliado
              </button>
            </div>
          )}

          <button type="submit" className="form-submit" style={{ marginTop: 22 }} disabled={status === 'sending'}>
            {status === 'sending' ? 'Guardando…' : 'Guardar cambios'}
          </button>
          {status === 'error' && (
            <div style={{ marginTop: 14, fontSize: 13, color: '#b42318' }}>{error}</div>
          )}
        </form>
      </div>
    </div>
  )
}

/**
 * Modal para asignar una nueva contraseña a un usuario.
 * @param {Object} props
 * @param {string} props.token
 * @param {{id: number, full_name: string, username: string}} props.user
 * @param {() => void} props.onClose
 * @returns {JSX.Element}
 */
function ResetPasswordModal({ token, user, onClose }) {
  useEscapeToClose(onClose)
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      await adminResetPassword(token, user.id, password)
      setStatus('sent')
    } catch (err) {
      setStatus('error')
      setError(err.message)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-dialog-head">
          <h3>Restablecer contraseña</h3>
          <button type="button" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--text-faint)', marginTop: -8, marginBottom: 16 }}>
          Nueva contraseña para <b>{user.full_name}</b> ({user.username}).
        </p>
        {status === 'sent' ? (
          <div className="alert-success" style={{ fontSize: 13.5, color: '#1e7a4d' }}>
            Contraseña actualizada correctamente.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="reset-password">Nueva contraseña</label>
              <input
                id="reset-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                placeholder="Mínimo 6 caracteres"
                required
              />
            </div>
            <button type="submit" className="form-submit" style={{ marginTop: 18 }} disabled={status === 'sending'}>
              {status === 'sending' ? 'Guardando…' : 'Restablecer contraseña'}
            </button>
            {status === 'error' && (
              <div style={{ marginTop: 14, fontSize: 13, color: '#b42318' }}>{error}</div>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
