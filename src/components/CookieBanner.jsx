/**
 * @file Aviso de cookies; el consentimiento se guarda en localStorage.
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import './CookieBanner.css'

const STORAGE_KEY = 'croma_cookie_consent'

/**
 * Indica si el usuario ya aceptó las cookies.
 * @returns {boolean} `false` también si localStorage no está disponible.
 */
function hasConsent() {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY))
  } catch {
    return false
  }
}

/**
 * Banner de cookies que se oculta tras aceptar.
 * @returns {JSX.Element|null}
 */
export default function CookieBanner() {
  const [visible, setVisible] = useState(() => !hasConsent())

  function accept() {
    try {
      localStorage.setItem(STORAGE_KEY, 'accepted')
    } catch {
      // ignore
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="cookie-banner" role="dialog" aria-label="Aviso de cookies">
      <p>
        Usamos cookies esenciales para el funcionamiento del sitio. Al continuar navegando aceptas nuestra{' '}
        <Link to="/tratamiento-de-datos">Política de Tratamiento de Datos</Link>.
      </p>
      <button type="button" className="cookie-banner-accept" onClick={accept}>
        Aceptar
      </button>
    </div>
  )
}
