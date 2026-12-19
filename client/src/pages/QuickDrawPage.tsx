import React, { useState } from 'react';
import { Trophy, RotateCcw } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ConfettiCanvas } from '../components/ConfettiCanvas';

export const QuickDrawPage: React.FC = () => {
  const [title, setTitle] = useState('Sorteo Especial MazzaSorteos');
  const [rawList, setRawList] = useState('Fabián\nElena\nJose\nJuan\nSofía\nCarlos\nLucía\nMateo');
  const [winnerCount, setWinnerCount] = useState(1);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [winners, setWinners] = useState<string[]>([]);

  const participants = rawList
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const runDraw = () => {
    if (participants.length < 2 || countdown !== null) return;
    setWinners([]);
    setCountdown(3);

    let c = 3;
    const interval = window.setInterval(() => {
      c -= 1;
      if (c > 0) {
        setCountdown(c);
      } else {
        window.clearInterval(interval);
        setCountdown(null);
        const pool = [...participants];
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const count = Math.min(Math.max(1, winnerCount), pool.length);
        setWinners(pool.slice(0, count));
      }
    }, 650);
  };

  return (
    <div>
      <Navbar />
      <ConfettiCanvas active={winners.length > 0} />

      <section className="ms-hero">
        <div className="ms-hero-inner">
          <h1>
            Sorteo Rápido de <span className="ms-gradient-text">Ganadores</span>
          </h1>
          <p>
            Pega una lista de participantes, elige cuántos premios vas a sortear y descubre a los
            ganadores al azar con cuenta regresiva.
          </p>
        </div>
      </section>

      <section className="ms-wizard-section">
        <div className="ms-wizard-container">
          <div className="ms-glass-card">
            <div className="ms-field-block">
              <label className="ms-field-label" htmlFor="qd-title">
                Título del Sorteo
              </label>
              <input
                id="qd-title"
                type="text"
                className="ms-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="ms-field-block">
              <label className="ms-field-label" htmlFor="qd-list">
                Lista de Participantes ({participants.length})
              </label>
              <textarea
                id="qd-list"
                className="ms-textarea"
                style={{ minHeight: 160, marginTop: 0 }}
                value={rawList}
                onChange={(e) => setRawList(e.target.value)}
                placeholder="Un participante por línea..."
              />
            </div>

            <div className="ms-field-block">
              <label className="ms-field-label" htmlFor="qd-count">
                Cantidad de Ganadores
              </label>
              <input
                id="qd-count"
                type="number"
                min={1}
                max={Math.max(1, participants.length)}
                className="ms-input"
                value={winnerCount}
                onChange={(e) => setWinnerCount(Number(e.target.value) || 1)}
              />
            </div>

            <button
              type="button"
              className="ms-btn ms-btn-primary ms-btn-full"
              disabled={participants.length < 2 || countdown !== null}
              onClick={runDraw}
            >
              <Trophy size={18} />
              <span>{countdown !== null ? `Sorteando en ${countdown}...` : '¡Elegir Ganadores!'}</span>
            </button>

            {countdown !== null && (
              <div
                style={{
                  textAlign: 'center',
                  fontSize: 64,
                  fontWeight: 900,
                  marginTop: 22,
                  color: 'var(--accent-cyan)',
                }}
              >
                {countdown}
              </div>
            )}

            {winners.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h3 style={{ margin: '0 0 12px', textAlign: 'center', fontSize: 20 }}>
                  🏆 Resultados de &quot;{title}&quot;
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {winners.map((w, idx) => (
                    <div
                      key={`${w}-${idx}`}
                      className="ms-detail-pill"
                      style={{
                        borderColor: 'rgba(16, 185, 129, 0.45)',
                        background: 'rgba(16, 185, 129, 0.12)',
                        fontSize: 17,
                      }}
                    >
                      <span style={{ fontWeight: 800, color: '#10B981' }}>
                        Puesto #{idx + 1}
                      </span>
                      <span style={{ fontWeight: 800 }}>{w}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="ms-btn-link-back"
                  onClick={() => setWinners([])}
                >
                  <RotateCcw size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Limpiar resultados
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
