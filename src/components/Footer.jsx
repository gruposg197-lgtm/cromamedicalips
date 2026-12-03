/**
 * @file Pie de página global con enlaces institucionales y datos de contacto.
 */

import { Link } from 'react-router-dom'
import Logo from './Logo'
import './Footer.css'

/**
 * Pie de página del sitio.
 * @returns {JSX.Element}
 */
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo dark />
          <p className="footer-about">
            Grupo de salud integral especializado en enfermedades huérfanas y de alto costo, con programas de salud
            ocupacional, SST, rehabilitación y home care para personas y empresas.
          </p>
        </div>

        <div>
          <div className="footer-heading">Programas</div>
          <ul className="footer-links">
            <li><Link to="/programas">Enfermedades huérfanas y de alto costo</Link></li>
            <li><Link to="/programas">Salud ocupacional y SST</Link></li>
            <li><Link to="/programas">Rehabilitación y medicina laboral</Link></li>
            <li><Link to="/programas">Asistencia y acompañamiento</Link></li>
            <li><Link to="/programas">Medicina y servicios especializados</Link></li>
          </ul>
        </div>

        <div>
          <div className="footer-heading">Institución</div>
          <ul className="footer-links">
            <li><Link to="/nosotros">Nosotros</Link></li>
            <li><Link to="/sedes">Sedes</Link></li>
            <li><Link to="/portal">Portal de pacientes</Link></li>
            <li><Link to="/seguridad-del-paciente">Seguridad del paciente</Link></li>
            <li><Link to="/pqrsf">PQRSF</Link></li>
            <li><Link to="/tratamiento-de-datos">Tratamiento de datos personales</Link></li>
            <li><Link to="/terminos-y-condiciones">Términos y condiciones</Link></li>
            <li>
              <a href={`${import.meta.env.BASE_URL}documentos/RUT-Croma-Medical-IPS.pdf`} target="_blank" rel="noopener noreferrer">
                RUT
              </a>
            </li>
            {/* Estados financieros: habilitar este link cuando se cargue el PDF en
                public/documentos/Estados-Financieros-Croma-Medical-IPS.pdf */}
          </ul>
        </div>

        <div>
          <div className="footer-heading">Contacto</div>
          <ul className="footer-links footer-contact">
            <li>+57 310 589 5425</li>
            <li>comercial@cromamedical.com</li>
            <li>CL 41 20 39 Park Way · Bogotá</li>
            <li><Link to="/contacto" className="footer-cta">Agendar atención →</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} Croma Medical · Salud Integral. Todos los derechos reservados.</span>
          <span>Habilitados ante la Secretaría de Salud · Colombia</span>
        </div>
      </div>
    </footer>
  )
}
