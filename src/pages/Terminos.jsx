/**
 * @file Página de Términos y condiciones de uso del sitio y el Portal.
 */

import { Link } from 'react-router-dom'
import { IconCheck, IconMail, IconShield, IconClock } from '../components/icons'
import { useMeta } from '../lib/useMeta'

const OBLIGACIONES = [
  'Usar el sitio y el Portal de Pacientes únicamente para fines lícitos',
  'Suministrar información veraz y actualizada en los formularios y trámites',
  'No intentar vulnerar la seguridad del sitio, el Portal o sus sistemas asociados',
  'No reproducir, distribuir ni modificar los contenidos del sitio sin autorización',
  'Respetar los derechos de propiedad intelectual de Croma Medical IPS y de terceros',
]

/**
 * Página de términos y condiciones.
 * @returns {JSX.Element}
 */
export default function Terminos() {
  useMeta({
    title: 'Términos y condiciones',
    description:
      'Términos y condiciones de uso del sitio web y del Portal de Pacientes de Croma Medical IPS.',
  })

  return (
    <>
      <section className="container page-hero page-intro" style={{ maxWidth: 780 }}>
        <span className="eyebrow">Legal</span>
        <h1>Términos y Condiciones</h1>
        <p>
          Estos términos regulan el acceso y uso del sitio web y del Portal de Pacientes y Empresas de Croma Medical
          IPS. Al usar este sitio aceptas las condiciones aquí descritas.
        </p>
      </section>

      <section className="container page-section" style={{ paddingTop: 0 }}>
        <div className="mv-card">
          <span className="eyebrow">Titular del sitio</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            <strong>CROMA MEDICAL IPS S.A.S.</strong> · NIT 901.470.470-2
            <br />
            Domicilio: Calle 41 20 39, Bogotá, Colombia
            <br />
            Correo de contacto: comercial@cromamedical.com
          </p>
        </div>
      </section>

      <section className="container page-section mv-grid">
        <div className="mv-card">
          <span className="eyebrow">Objeto del sitio</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            Este sitio tiene fines informativos sobre los servicios de salud de Croma Medical IPS y permite
            agendar atención, radicar PQRSF y, para pacientes y empresas registradas, acceder a su Portal de
            documentos. No sustituye la consulta médica ni constituye asesoría clínica.
          </p>
        </div>
        <div className="mv-card is-dark">
          <span className="eyebrow">Portal de pacientes y empresas</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            El acceso al Portal es personal e intransferible. El usuario es responsable de la confidencialidad de
            sus credenciales y de toda actividad realizada con su cuenta.
          </p>
        </div>
      </section>

      <section className="bg-soft-between">
        <div className="container page-section">
          <div style={{ maxWidth: 640 }}>
            <span className="eyebrow">Compromisos del usuario</span>
            <h2 style={{ fontSize: 32, marginTop: 16 }}>Al usar este sitio, el usuario se compromete a</h2>
          </div>
          <ul
            className="check-list"
            style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px 32px', maxWidth: 920 }}
          >
            {OBLIGACIONES.map((item) => (
              <li key={item}>
                <IconCheck size={18} />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container page-section mv-grid">
        <div className="mv-card">
          <span className="eyebrow">Propiedad intelectual</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            Los textos, imágenes, logotipos y demás contenidos de este sitio son propiedad de Croma Medical IPS o
            de sus licenciantes, y están protegidos por la normatividad de propiedad intelectual vigente.
          </p>
        </div>
        <div className="mv-card is-dark">
          <span className="eyebrow">Disponibilidad y cambios</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            Croma Medical IPS puede modificar, suspender o descontinuar contenidos o funcionalidades del sitio en
            cualquier momento, sin que ello genere responsabilidad alguna frente al usuario.
          </p>
        </div>
      </section>

      <section className="container page-section" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Dudas o reclamos</span>
        <h2 style={{ fontSize: 32, marginTop: 16 }}>¿Tienes una duda sobre estos términos?</h2>
        <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-muted)', marginTop: 16 }}>
          Puedes escribirnos directamente o radicar tu solicitud a través de nuestro canal de PQRSF.
        </p>
        <div className="pillars-grid" style={{ marginTop: 28 }}>
          <div className="pillar-card">
            <div className="pillar-icon">
              <IconMail size={22} />
            </div>
            <h3>Escríbenos</h3>
            <p>comercial@cromamedical.com</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">
              <IconShield size={22} />
            </div>
            <h3>Ley aplicable</h3>
            <p>Estos términos se rigen por las leyes de la República de Colombia.</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">
              <IconClock size={22} />
            </div>
            <h3>Vigencia</h3>
            <p>Estos términos aplican desde su publicación y mientras el usuario use el sitio o el Portal.</p>
          </div>
        </div>
        <div style={{ marginTop: 32 }}>
          <Link to="/pqrsf" className="btn btn-navy">
            Radicar PQRSF →
          </Link>
        </div>
        <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginTop: 24 }}>
          Última actualización: noviembre de 2026.
        </p>
      </section>
    </>
  )
}
