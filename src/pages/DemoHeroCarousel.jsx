/**
 * @file Hero con carrusel de programas: la tarjeta siguiente "crece" hasta cubrir el fondo.
 * Se usa en Programas y también se expone en /demo-efecto-hero.
 */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './DemoHeroCarousel.css'

const PROGRAMS = [
  {
    tag: 'Prevención y trabajo',
    title: 'Salud Ocupacional',
    text: 'Evaluaciones y exámenes médicos ocupacionales con énfasis en la salud y seguridad del trabajador.',
    image: 'https://images.unsplash.com/photo-1666887360680-9dc27a1d2753?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1666887360680-9dc27a1d2753?auto=format&fit=crop&w=400&q=80',
    slug: 'salud-ocupacional',
  },
  {
    tag: 'Bienestar',
    title: 'Promoción y Prevención',
    text: 'Programas de promoción de la salud y prevención de la enfermedad para mantener el bienestar a lo largo del tiempo.',
    image: 'https://images.unsplash.com/photo-1612277795009-f95f2e8c4a02?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1612277795009-f95f2e8c4a02?auto=format&fit=crop&w=400&q=80',
    slug: 'promocion-prevencion',
  },
  {
    tag: 'Gestión de riesgos',
    title: 'Seguridad y Salud en el Trabajo',
    text: 'Diseño, ejecución y auditoría de los sistemas de gestión que protegen la seguridad y salud de los trabajadores.',
    image: 'https://images.unsplash.com/photo-1759922378222-47ad736a174d?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1759922378222-47ad736a174d?auto=format&fit=crop&w=400&q=80',
    cardLabel: 'Seguridad y Salud',
    slug: 'sst',
  },
  {
    tag: 'Recuperación',
    title: 'Rehabilitación y Medicina Laboral',
    text: 'Procesos de rehabilitación y medicina laboral para recuperar la funcionalidad y el bienestar.',
    image: 'https://images.unsplash.com/photo-1772122028843-9139d23af4fb?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1772122028843-9139d23af4fb?auto=format&fit=crop&w=400&q=80',
    slug: 'rehabilitacion-medicina-laboral',
  },
  {
    tag: 'En casa',
    title: 'Asistencia y Acompañamiento',
    text: 'Home Care especializado: atención en casa y a distancia para un cuidado continuo, cómodo y cercano.',
    image: 'https://images.unsplash.com/photo-1765896387387-0538bc9f997e?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1765896387387-0538bc9f997e?auto=format&fit=crop&w=400&q=80',
    cardLabel: 'Home Care',
    slug: 'asistencia-acompanamiento',
  },
  {
    tag: 'Especializada',
    title: 'Medicina y Servicios Especializados',
    text: 'Atención médica general y especializada para el manejo de afecciones complejas.',
    image: 'https://images.unsplash.com/photo-1758691461935-202e2ef6b69f?auto=format&fit=crop&w=1920&q=80',
    thumb: 'https://images.unsplash.com/photo-1758691461935-202e2ef6b69f?auto=format&fit=crop&w=400&q=80',
    cardLabel: 'Medicina Especializada',
    slug: 'medicina-especializada',
  },
]

const AUTO_MS = 6000
const GROW_MS = 900

/**
 * Flecha SVG para los controles del carrusel.
 * @param {Object} props
 * @param {'left'|'right'} [props.dir='right']
 * @returns {JSX.Element}
 */
function ArrowIcon({ dir = 'right' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={dir === 'right' ? 'M5 12h14M13 6l6 6-6 6' : 'M19 12H5M11 6l-6 6 6 6'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Carrusel hero de programas con avance automático cada AUTO_MS.
 * @returns {JSX.Element}
 */
export default function DemoHeroCarousel() {
  const [items, setItems] = useState(PROGRAMS)
  const [isAnimating, setIsAnimating] = useState(false)
  const [overlay, setOverlay] = useState(null)
  const [textItem, setTextItem] = useState(PROGRAMS[0])
  const [activeImage, setActiveImage] = useState(PROGRAMS[0].title)

  const heroRef = useRef(null)
  const stageRef = useRef(null)
  const firstCardRef = useRef(null)
  const growTimeoutRef = useRef(null)
  const rafRef = useRef(null)

  const upcoming = items.slice(1, 5)
  const slideNumber = PROGRAMS.findIndex((p) => p.title === textItem.title) + 1

  /**
   * Cierra la animación de avance: rota la lista y retira el overlay.
   */
  function finalizeNext() {
    if (growTimeoutRef.current) {
      clearTimeout(growTimeoutRef.current)
      growTimeoutRef.current = null
    }
    setItems((prev) => {
      const [first, ...rest] = prev
      return [...rest, first]
    })
    setOverlay(null)
    setIsAnimating(false)
  }

  /**
   * Avanza al siguiente programa animando un overlay desde la primera tarjeta al hero completo.
   * No hace nada si ya hay una animación en curso.
   */
  function next() {
    if (isAnimating || !firstCardRef.current || !stageRef.current) return
    setIsAnimating(true)

    const cardRect = firstCardRef.current.getBoundingClientRect()
    const heroRect = stageRef.current.getBoundingClientRect()
    const nextItem = items[1]

    // El texto y el fondo "real" cambian en el mismo instante en que arranca el crecimiento
    // de la imagen. El fondo real tarda en hacer su propio crossfade (0.9s) igual que el
    // overlay tarda en crecer, así que si esperáramos a que el overlay terminara para recién
    // ahí cambiar el fondo, al quitar el overlay se vería un destello: la imagen volvería
    // brevemente a la anterior antes de volver a desvanecerse hacia la nueva.
    setTextItem(nextItem)
    setActiveImage(nextItem.title)

    setOverlay({
      image: nextItem.image,
      top: cardRect.top - heroRect.top,
      left: cardRect.left - heroRect.left,
      width: cardRect.width,
      height: cardRect.height,
      radius: 20,
      grown: false,
    })

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        setOverlay((prevOverlay) =>
          prevOverlay
            ? { ...prevOverlay, top: 0, left: 0, width: heroRect.width, height: heroRect.height, radius: 0, grown: true }
            : prevOverlay
        )
      })
    })

    // El cierre real ocurre cuando termina la transición CSS (transitionend), no con un
    // temporizador fijo: un setTimeout a los 900ms puede disparar unos milisegundos antes
    // de que el navegador pinte el último frame de la transición (por el retraso del doble
    // rAF), y ese desfase se ve como un parpadeo al intercambiar el overlay por el fondo
    // real. Este setTimeout queda solo como respaldo por si transitionend no llega a disparar.
    growTimeoutRef.current = setTimeout(finalizeNext, GROW_MS + 200)
  }

  /**
   * Retrocede al programa anterior sin animación de crecimiento.
   */
  function prev() {
    if (isAnimating) return
    const last = items[items.length - 1]
    setTextItem(last)
    setActiveImage(last.title)
    setItems((p) => [p[p.length - 1], ...p.slice(0, -1)])
  }

  useEffect(() => {
    const id = setInterval(next, AUTO_MS)
    return () => clearInterval(id)
  }, [items])

  useEffect(() => {
    return () => {
      clearTimeout(growTimeoutRef.current)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <section className="dh-hero" ref={heroRef}>
      <div className="dh-stage" ref={stageRef}>
        <div className="dh-bg-layer">
          {items.map((it) => (
            <div
              key={it.title}
              className={`dh-bg-image ${it.title === activeImage ? 'is-active' : ''}`}
              style={{ backgroundImage: `url(${it.image})` }}
            />
          ))}
        </div>
        <div className="dh-scrim" />

        <div className="dh-content">
          <div className="dh-text" key={textItem.title}>
            <div className="dh-location">
              <span className="dh-dash" />
              {textItem.tag} · Croma Medical
            </div>
            <h1 className="dh-title">{textItem.title}</h1>
            <p className="dh-desc">{textItem.text}</p>
            <div className="dh-actions">
              <Link to="/contacto" className="dh-btn-round" aria-label="Solicitar atención">
                <ArrowIcon />
              </Link>
              <Link to={`/programas#${textItem.slug}`} className="dh-btn-pill">
                Conocer programa
              </Link>
            </div>
          </div>

          <div className="dh-cards">
            {upcoming.map((it, idx) => (
              <button
                key={it.title}
                type="button"
                ref={idx === 0 ? firstCardRef : null}
                className="dh-card"
                style={{ backgroundImage: `url(${it.thumb})`, visibility: idx === 0 && overlay ? 'hidden' : 'visible' }}
                onClick={idx === 0 ? next : undefined}
              >
                <div className="dh-card-foot">
                  <span className="dh-dash" />
                  <div className="dh-card-location">{it.tag}</div>
                  <div className="dh-card-name">{it.cardLabel || it.title}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="dh-controls">
          <button type="button" className="dh-arrow" onClick={prev} aria-label="Destino anterior">
            <ArrowIcon dir="left" />
          </button>
          <button type="button" className="dh-arrow" onClick={next} aria-label="Siguiente destino">
            <ArrowIcon />
          </button>
          <div className="dh-slide-number">
            {String(slideNumber).padStart(2, '0')}
            <span>/ 06</span>
          </div>
        </div>

        {overlay && (
          <div
            className={`dh-overlay ${overlay.grown ? 'is-grown' : ''}`}
            onTransitionEnd={(e) => {
              if (e.propertyName === 'width') finalizeNext()
            }}
            style={{
              top: overlay.top,
              left: overlay.left,
              width: overlay.width,
              height: overlay.height,
              borderRadius: overlay.radius,
              backgroundImage: `url(${overlay.image})`,
            }}
          />
        )}
      </div>
    </section>
  )
}
