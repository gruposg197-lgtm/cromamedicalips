/**
 * @file Hook para fijar título, descripción, Open Graph/Twitter y canonical por ruta (sin SSR).
 */

import { useEffect } from 'react'

const SITE_NAME = 'Croma Medical · Salud Integral'
const DEFAULT_TITLE = 'Croma Medical IPS · Salud Integral'
const DEFAULT_DESCRIPTION =
  'Grupo de salud integral en Bogotá: enfermedades huérfanas y de alto costo, salud ocupacional, SST, rehabilitación, home care y medicina especializada.'
const SITE_URL = 'https://cromamedical.com'

/**
 * Crea (si no existe) o actualiza una etiqueta `<meta>` en `<head>`.
 * @param {'name'|'property'} attr - Atributo que identifica la etiqueta.
 * @param {string} key - Valor del atributo, p. ej. "og:title".
 * @param {string} content
 * @returns {void}
 */
function setMetaTag(attr, key, content) {
  let el = document.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Crea o actualiza `<link rel="canonical">`.
 * @param {string} href - URL absoluta canónica.
 * @returns {void}
 */
function setCanonical(href) {
  let el = document.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

// Actualiza el título, la descripción y las etiquetas Open Graph/Twitter de la
// página actual. Al ser una SPA sin SSR, los rastreadores sociales que no
// ejecutan JS seguirán viendo las etiquetas estáticas de index.html, pero
// buscadores como Google (que sí renderizan JS) e historial/pestañas del
// navegador reflejan el título y la descripción por ruta.
/**
 * Aplica título, descripción, etiquetas OG/Twitter y canonical de la ruta actual.
 * @param {Object} [meta]
 * @param {string} [meta.title] - Título de la página; se le añade el nombre del sitio.
 * @param {string} [meta.description] - Descripción; por defecto la del sitio.
 * @returns {void}
 */
export function useMeta({ title, description } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE
    const desc = description || DEFAULT_DESCRIPTION
    const url = `${SITE_URL}${window.location.pathname}`

    document.title = fullTitle
    setMetaTag('name', 'description', desc)
    setMetaTag('property', 'og:title', fullTitle)
    setMetaTag('property', 'og:description', desc)
    setMetaTag('property', 'og:url', url)
    setMetaTag('name', 'twitter:title', fullTitle)
    setMetaTag('name', 'twitter:description', desc)
    setCanonical(url)
  }, [title, description])
}
