/**
 * @file Raíz de la SPA: router (con basename = BASE_URL), layout común y rutas.
 */

import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import WhatsAppButton from './components/WhatsAppButton'
import CookieBanner from './components/CookieBanner'
import Home from './pages/Home'
import Nosotros from './pages/Nosotros'
import Programas from './pages/Programas'
import Sedes from './pages/Sedes'
import Contacto from './pages/Contacto'
import Portal from './pages/Portal'
import SeguridadPaciente from './pages/SeguridadPaciente'
import Pqrsf from './pages/Pqrsf'
import TratamientoDatos from './pages/TratamientoDatos'
import Terminos from './pages/Terminos'
import DemoHeroCarousel from './pages/DemoHeroCarousel'

/**
 * Lleva el scroll al inicio cada vez que cambia la ruta.
 * @returns {null}
 */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/**
 * Componente raíz: Navbar, rutas, Footer, botón de WhatsApp y aviso de cookies.
 * @returns {JSX.Element}
 */
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/programas" element={<Programas />} />
          <Route path="/sedes" element={<Sedes />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/portal" element={<Portal />} />
          <Route path="/seguridad-del-paciente" element={<SeguridadPaciente />} />
          <Route path="/pqrsf" element={<Pqrsf />} />
          <Route path="/tratamiento-de-datos" element={<TratamientoDatos />} />
          <Route path="/terminos-y-condiciones" element={<Terminos />} />
          <Route path="/demo-efecto-hero" element={<DemoHeroCarousel />} />
        </Routes>
      </main>
      <Footer />
      <WhatsAppButton />
      <CookieBanner />
    </BrowserRouter>
  )
}
