import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ConfettiCanvas } from '../components/ConfettiCanvas';

const WHEEL_COLORS = [
  '#4F46E5',
  '#06B6D4',
  '#10B981',
  '#7C3AED',
  '#F59E0B',
  '#0EA5E9',
  '#14B8A6',
  '#EC4899',
];

export const WheelPage: React.FC = () => {
  const [text, setText] = useState('Fabián\nElena\nJose\nJuan\nSofía\nCarlos');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const items = text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const spin = () => {
    if (spinning || items.length < 2) return;
    setSpinning(true);
    setWinner(null);

    const winIdx = Math.floor(Math.random() * items.length);
    const sliceDeg = 360 / items.length;
    const targetSliceCenter = winIdx * sliceDeg + sliceDeg / 2;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 3));
    const currentMod = rotation % 360;
    const finalRotation = rotation - currentMod + extraSpins + (360 - targetSliceCenter);

    setRotation(finalRotation);
    window.setTimeout(() => {
      setSpinning(false);
      setWinner(items[winIdx]);
    }, 4100);
  };

  return (
    <div>
      <Navbar />
      <ConfettiCanvas active={Boolean(winner)} />

      <section className="ms-hero">
        <div className="ms-hero-inner">
          <h1>
            Ruleta <span className="ms-gradient-text">Interactiva</span>
          </h1>
          <p>
            Ingresa opciones o nombres y gira la ruleta en vivo para elegir un ganador con total
            transparencia.
          </p>
        </div>
      </section>

      <section className="ms-wizard-section">
        <div className="ms-wizard-container" style={{ maxWidth: 840 }}>
          <div
            className="ms-glass-card"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 32,
              alignItems: 'center',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  position: 'relative',
                  width: 300,
                  height: 300,
                  margin: '0 auto 20px',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: -12,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 0,
                    height: 0,
                    borderLeft: '14px solid transparent',
                    borderRight: '14px solid transparent',
                    borderTop: '24px solid #FBBF24',
                    zIndex: 5,
                    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.35))',
                  }}
                />
                <svg
                  viewBox="0 0 300 300"
                  width="300"
                  height="300"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning
                      ? 'transform 4s cubic-bezier(0.14, 0.85, 0.18, 1)'
                      : 'none',
                    filter: 'drop-shadow(0 12px 26px rgba(6,182,212,0.22))',
                  }}
                >
                  {items.length >= 2 ? (
                    items.map((label, i) => {
                      const slice = (2 * Math.PI) / items.length;
                      const start = i * slice - Math.PI / 2;
                      const end = start + slice;
                      const x1 = 150 + 142 * Math.cos(start);
                      const y1 = 150 + 142 * Math.sin(start);
                      const x2 = 150 + 142 * Math.cos(end);
                      const y2 = 150 + 142 * Math.sin(end);
                      const largeArc = slice > Math.PI ? 1 : 0;
                      const midAngle = ((start + end) / 2) * (180 / Math.PI);
                      return (
                        <g key={`${label}-${i}`}>
                          <path
                            d={`M 150 150 L ${x1} ${y1} A 142 142 0 ${largeArc} 1 ${x2} ${y2} Z`}
                            fill={WHEEL_COLORS[i % WHEEL_COLORS.length]}
                            stroke="#0f172a"
                            strokeWidth="2"
                          />
                          <text
                            x="150"
                            y="150"
                            fill="#ffffff"
                            fontSize={items.length > 10 ? 11 : 13.5}
                            fontWeight="800"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${midAngle} 150 150) translate(88 0)`}
                          >
                            {label.length > 12 ? `${label.slice(0, 11)}…` : label}
                          </text>
                        </g>
                      );
                    })
                  ) : (
                    <circle cx="150" cy="150" r="142" fill="#1e293b" />
                  )}
                  <circle cx="150" cy="150" r="24" fill="#0f172a" stroke="#38BDF8" strokeWidth="3" />
                </svg>
              </div>

              <button
                type="button"
                className="ms-btn ms-btn-primary"
                style={{ minWidth: 220 }}
                disabled={spinning || items.length < 2}
                onClick={spin}
              >
                <Sparkles size={18} />
                <span>{spinning ? 'Girando...' : '¡Girar Ruleta!'}</span>
              </button>

              {winner && (
                <div
                  className="ms-alert ms-alert-success"
                  style={{ marginTop: 18, justifyContent: 'center', fontSize: 17 }}
                >
                  <span>
                    🏆 ¡Ganador/a: <strong>{winner}</strong>!
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="ms-field-label" htmlFor="wheel-names">
                Participantes u opciones (uno por línea)
              </label>
              <textarea
                id="wheel-names"
                className="ms-textarea"
                style={{ minHeight: 240, marginTop: 0 }}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Escribe un nombre por línea..."
              />
              <span className="ms-field-helper">
                {items.length} participantes activos en la ruleta (mínimo 2).
              </span>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
