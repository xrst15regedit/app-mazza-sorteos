import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Gift,
  ImageDown,
  QrCode,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: '¿Funciona en cualquier celular y navegador sin instalar nada?',
    a: '¡Sí! MazzaSorteos funciona como una aplicación web completa en la nube. Cuando compartes el enlace en WhatsApp o muestras el código QR, tus amigos entran directamente desde su navegador (Chrome, Safari, Edge, etc.) desde cualquier lugar.',
  },
  {
    q: '¿Cómo evita MazzaSorteos que alguien haga trampa o espíe?',
    a: 'Cada participante confirma su identidad y su resultado solo puede revelarse una única vez. Apenas lo descubre, su nombre queda bloqueado con un check verde en el servidor. Además, las asignaciones nunca viajan en la lista pública.',
  },
  {
    q: '¿Qué pasa si revelé mi Amigo Secreto y cerré la pestaña sin querer?',
    a: 'MazzaSorteos guarda un comprobante cifrado en tu propio celular/navegador para que puedas volver a consultar tu resultado y descargar tu tarjeta desde ese mismo dispositivo, mientras sigue bloqueado para todos los demás. Y si cambiaste de teléfono, el organizador puede desbloquearte con un clic.',
  },
  {
    q: '¿Cómo funcionan las Pistas o Lista de Deseos de Regalo?',
    a: 'Después de descubrir a quién le regalas, puedes escribir qué cosas te gustaría recibir (talla, gustos, ideas). La persona a la que le tocaste verá automáticamente tus pistas cuando consulte su tarjeta.',
  },
  {
    q: '¿Puedo configurar exclusiones para que parejas no se regalen entre sí?',
    a: 'Claro que sí. En el Paso 2 puedes desplegar cualquier participante y marcar a quiénes NO le puede tocar regalar. Nuestro motor algorítmico verifica al instante que exista un sorteo matemático válido.',
  },
  {
    q: '¿Qué monedas y opciones soporta el evento?',
    a: 'Puedes elegir Soles (S/), Dólares ($), Euros (€), Pesos (MX$, COP, ARS, CLP) o cualquier monto personalizado, además de fecha de intercambio, lugar/modalidad y notas del organizador.',
  },
];

export const LandingInfo: React.FC<{ onScrollToForm: () => void }> = ({ onScrollToForm }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      <hr className="ms-content-divider" />

      {/* Feature Grid */}
      <section className="ms-section" id="funciones">
        <div className="ms-section-inner">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 12px' }}>
            <h2>Todo lo que incluye MazzaSorteos</h2>
            <p>
              Diseñado con tecnología rápida, interfaz moderna en modo oscuro/claro y herramientas
              pensadas para que ningún sorteo falle.
            </p>
          </div>

          <div className="ms-features-grid">
            <div className="ms-feature-card">
              <div className="ms-feature-icon">
                <ShieldCheck size={24} />
              </div>
              <h3>Anti-Trampas Real + Memoria Local</h3>
              <p>
                Revelación de un solo uso bloqueada en servidor, con respaldo inteligente en el
                propio dispositivo del participante por si cierra la ventana.
              </p>
            </div>

            <div className="ms-feature-card">
              <div className="ms-feature-icon">
                <Gift size={24} />
              </div>
              <h3>Lista de Deseos y Pistas</h3>
              <p>
                Cada participante puede escribir pistas o ideas de regalo para ayudar a su Amigo
                Secreto sin revelar quién es quién.
              </p>
            </div>

            <div className="ms-feature-card">
              <div className="ms-feature-icon">
                <QrCode size={24} />
              </div>
              <h3>WhatsApp, Links Privados y QR</h3>
              <p>
                Comparte un enlace grupal en WhatsApp, envía enlaces individuales por persona o
                muestra un código QR escaneable en vivo.
              </p>
            </div>

            <div className="ms-feature-card">
              <div className="ms-feature-icon">
                <Sliders size={24} />
              </div>
              <h3>Exclusiones Matemáticas</h3>
              <p>
                Evita que parejas o familiares directos se saquen entre sí. Nuestro algoritmo
                garantiza asignaciones 100% justas y sin ciclos rotos.
              </p>
            </div>

            <div className="ms-feature-card">
              <div className="ms-feature-icon">
                <Users size={24} />
              </div>
              <h3>Pegado Rápido desde WhatsApp</h3>
              <p>
                ¿Ya tienes la lista de amigos en un chat? Pégala entera de un solo golpe y
                MazzaSorteos separa y limpia todos los nombres automáticamente.
              </p>
            </div>

            <div className="ms-feature-card">
              <div className="ms-feature-icon">
                <ImageDown size={24} />
              </div>
              <h3>Tarjeta HD Descargable</h3>
              <p>
                Al girar la tragamonedas con confeti, cada invitado puede guardar una tarjeta PNG
                de alta definición con todos los datos del intercambio.
              </p>
            </div>
          </div>
        </div>
      </section>

      <hr className="ms-content-divider" />

      {/* How it works */}
      <section className="ms-section" id="como-funciona">
        <div className="ms-section-inner">
          <div
            className="ms-glass-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Sparkles size={22} color="#38BDF8" />
              <h2 style={{ margin: 0, fontSize: 24 }}>¿Cómo organizar tu sorteo en 30 segundos?</h2>
            </div>
            <ol style={{ margin: 0, paddingLeft: 22 }}>
              <li style={{ marginBottom: 8 }}>
                <strong>Agrega los participantes:</strong> Escríbelos uno por uno o usa{' '}
                <em>&quot;Pegar lista rápida&quot;</em> para importarlos desde tu grupo de WhatsApp.
              </li>
              <li style={{ marginBottom: 8 }}>
                <strong>Configura exclusiones opcionales:</strong> Indica si hay personas que no
                pueden regalarse entre sí.
              </li>
              <li style={{ marginBottom: 8 }}>
                <strong>Personaliza el evento:</strong> Define organizador, moneda (<code>S/</code>,{' '}
                <code>$</code>, <code>€</code>...), presupuesto, fecha, lugar y reglas.
              </li>
              <li>
                <strong>Comparte y monitorea:</strong> Envía el link por WhatsApp o muestra el QR y
                revisa desde tu Panel del Organizador quiénes ya descubrieron su Amigo Secreto.
              </li>
            </ol>
            <div>
              <button
                type="button"
                className="ms-btn ms-btn-primary"
                onClick={onScrollToForm}
              >
                Empezar mi sorteo ahora
              </button>
            </div>
          </div>
        </div>
      </section>

      <hr className="ms-content-divider" />

      {/* FAQ */}
      <section className="ms-section" id="preguntas-frecuentes">
        <div className="ms-section-inner">
          <h2 style={{ textAlign: 'center', marginBottom: 24 }}>Preguntas Frecuentes</h2>
          <div className="ms-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div className="ms-faq-item" key={item.q}>
                  <button
                    type="button"
                    className="ms-faq-question"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp size={20} color="#06B6D4" style={{ flexShrink: 0 }} />
                    ) : (
                      <ChevronDown size={20} color="#94A3B8" style={{ flexShrink: 0 }} />
                    )}
                  </button>
                  {isOpen && <div className="ms-faq-answer">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
};
