/**
 * @file Página de la Política de Tratamiento de Datos Personales (Ley 1581 de 2012).
 */

import { Link } from 'react-router-dom'
import { IconCheck, IconMail, IconShield, IconUsers, IconClock } from '../components/icons'
import { useMeta } from '../lib/useMeta'

const FINALIDADES = [
  'Prestación de servicios de salud y gestión de la historia clínica',
  'Agendamiento, atención y seguimiento de citas y tratamientos',
  'Facturación y trámites administrativos ante aseguradoras y entidades pagadoras',
  'Atención de peticiones, quejas, reclamos, sugerencias y felicitaciones (PQRSF)',
  'Acceso y uso del Portal de Pacientes y Empresas',
  'Reportes a entidades de vigilancia y control del sistema de salud',
  'Fines estadísticos y epidemiológicos en el marco de nuestros programas',
  'Envío de información sobre nuestros servicios, únicamente si el titular lo autoriza',
]

const DERECHOS = [
  'Conocer, actualizar y rectificar tus datos personales',
  'Solicitar prueba de la autorización otorgada',
  'Ser informado sobre el uso que se le ha dado a tus datos',
  'Presentar quejas ante la Superintendencia de Industria y Comercio',
  'Revocar la autorización y/o solicitar la supresión del dato',
  'Acceder de forma gratuita a tus datos personales',
]

/**
 * Página de tratamiento de datos personales.
 * @returns {JSX.Element}
 */
export default function TratamientoDatos() {
  useMeta({
    title: 'Tratamiento de datos personales',
    description:
      'Política de Tratamiento de Datos Personales de Croma Medical IPS, conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013.',
  })

  return (
    <>
      <section className="container page-hero page-intro" style={{ maxWidth: 780 }}>
        <span className="eyebrow">Protección de datos</span>
        <h1>Política de Tratamiento de Datos Personales</h1>
        <p>
          En Croma Medical IPS protegemos la información personal y de salud de nuestros pacientes, empresas aliadas
          y usuarios del sitio, en cumplimiento de la Ley 1581 de 2012, el Decreto 1377 de 2013 y demás normas que las
          modifiquen o complementen.
        </p>
      </section>

      <section className="container page-section" style={{ paddingTop: 0 }}>
        <div className="mv-card">
          <span className="eyebrow">Responsable del tratamiento</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            <strong>CROMA MEDICAL IPS S.A.S.</strong> · NIT 901.470.470-2
            <br />
            Domicilio: Calle 41 20 39, Bogotá, Colombia
            <br />
            Correo de contacto: comercial@cromamedical.com
          </p>
        </div>
      </section>

      <section className="bg-soft-between">
        <div className="container page-section">
          <div style={{ maxWidth: 640 }}>
            <span className="eyebrow">Finalidades</span>
            <h2 style={{ fontSize: 32, marginTop: 16 }}>Para qué usamos tus datos</h2>
          </div>
          <ul
            className="check-list"
            style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px 32px', maxWidth: 920 }}
          >
            {FINALIDADES.map((item) => (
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
          <span className="eyebrow">Datos sensibles (datos de salud)</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            Los datos relacionados con tu salud son considerados <strong>datos sensibles</strong> por la ley. No
            estás obligado a autorizar su tratamiento; sin embargo, son necesarios para poder prestarte nuestros
            servicios de salud. Se manejan bajo reserva de la historia clínica y con medidas reforzadas de
            confidencialidad.
          </p>
        </div>
        <div className="mv-card is-dark">
          <span className="eyebrow">Menores de edad</span>
          <p style={{ marginTop: 14, lineHeight: 1.7 }}>
            El tratamiento de datos de menores de edad se realiza garantizando el respeto a sus derechos
            prevalentes, y requiere la autorización previa de su representante legal o tutor.
          </p>
        </div>
      </section>

      <section className="bg-soft-between">
        <div className="container page-section">
          <div style={{ maxWidth: 640 }}>
            <span className="eyebrow">Tus derechos</span>
            <h2 style={{ fontSize: 32, marginTop: 16 }}>Como titular de tus datos personales</h2>
          </div>
          <ul
            className="check-list"
            style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px 32px', maxWidth: 920 }}
          >
            {DERECHOS.map((item) => (
              <li key={item}>
                <IconCheck size={18} />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container page-section" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Ejercer tus derechos</span>
        <h2 style={{ fontSize: 32, marginTop: 16 }}>¿Quieres consultar, actualizar o eliminar tus datos?</h2>
        <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-muted)', marginTop: 16 }}>
          Puedes radicar tu solicitud a través de nuestro formulario de PQRSF o escribiéndonos directamente.
          Atendemos las consultas en un máximo de 10 días hábiles (prorrogables 5 días hábiles) y los reclamos en un
          máximo de 15 días hábiles (prorrogables 8 días hábiles), conforme a la ley.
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
            <h3>Confidencialidad</h3>
            <p>Tu información se maneja con total reserva y respeto.</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">
              <IconUsers size={22} />
            </div>
            <h3>Radica tu solicitud</h3>
            <p>A través de nuestro canal de PQRSF, disponible para todos los titulares.</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">
              <IconClock size={22} />
            </div>
            <h3>Vigencia</h3>
            <p>
              Esta política aplica a las bases de datos de Croma Medical IPS mientras cumplan su finalidad, y en el
              caso de la historia clínica, durante el término que exige la normatividad vigente en salud.
            </p>
          </div>
        </div>
        <div style={{ marginTop: 32 }}>
          <Link to="/pqrsf" className="btn btn-navy">
            Radicar solicitud de datos personales →
          </Link>
        </div>
      </section>

      <section className="container page-section" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Tiempo de conservación</span>
        <h2 style={{ fontSize: 32, marginTop: 16 }}>¿Cuánto tiempo guardamos tus datos?</h2>
        <ul className="check-list" style={{ marginTop: 24, maxWidth: 760 }}>
          <li>
            <IconClock size={18} />
            <strong>Historia clínica:</strong> mínimo 15 años desde la última atención, conforme a la
            Resolución 1995 de 1999 y demás normas que la modifiquen.
          </li>
          <li>
            <IconClock size={18} />
            <strong>Datos de facturación y trámites administrativos:</strong> durante el término exigido por la
            normatividad tributaria y de archivo vigente en Colombia.
          </li>
          <li>
            <IconClock size={18} />
            <strong>PQRSF:</strong> durante el tiempo de gestión de la solicitud y el término legal de
            conservación de registros de atención al usuario.
          </li>
          <li>
            <IconClock size={18} />
            <strong>Datos del Portal de Pacientes y Empresas:</strong> mientras la cuenta esté activa; se eliminan o
            anonimizan al cierre de la cuenta, salvo que una norma exija conservarlos más tiempo.
          </li>
          <li>
            <IconClock size={18} />
            <strong>Datos de formularios del sitio web (contacto):</strong> hasta 2 años desde el último contacto,
            o antes si el titular solicita su supresión y no hay una obligación legal que impida eliminarlos.
          </li>
        </ul>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 20, maxWidth: 760 }}>
          Vencidos estos plazos, o cuando el dato ya no sea necesario para la finalidad que motivó su recolección,
          Croma Medical IPS procede a su eliminación segura o anonimización.
        </p>
      </section>

      <section className="container page-section" style={{ maxWidth: 820 }}>
        <span className="eyebrow">Encargados del tratamiento</span>
        <h2 style={{ fontSize: 32, marginTop: 16 }}>Qué terceros procesan tus datos por nosotros</h2>
        <p style={{ fontSize: 16, lineHeight: 1.7, color: 'var(--text-muted)', marginTop: 16, maxWidth: 760 }}>
          Croma Medical IPS no vende ni comparte tus datos con fines comerciales de terceros. Para operar el sitio
          y el Portal nos apoyamos en los siguientes encargados del tratamiento, que solo procesan la información
          necesaria para prestar su servicio:
        </p>
        <ul className="check-list" style={{ marginTop: 20, maxWidth: 760 }}>
          <li>
            <IconCheck size={18} />
            <strong>Proveedor de hosting:</strong> alojamiento del sitio web y envío de correos de los formularios
            de contacto y PQRSF.
          </li>
          <li>
            <IconCheck size={18} />
            <strong>Microsoft 365 / SharePoint:</strong> almacenamiento de los documentos que se consultan desde el
            Portal de Pacientes y Empresas.
          </li>
        </ul>
        <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginTop: 24 }}>
          Última actualización: noviembre de 2026.
        </p>
      </section>
    </>
  )
}
