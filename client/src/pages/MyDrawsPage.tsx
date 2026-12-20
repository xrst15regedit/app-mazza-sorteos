import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Gift, Plus, Settings, ShieldCheck, Trash2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { getSavedDraws, removeSavedDrawLocally, SavedDrawEntry } from '../utils/api';

export const MyDrawsPage: React.FC = () => {
  const [draws, setDraws] = useState<SavedDrawEntry[]>(() => getSavedDraws());
  const [expiredCodes, setExpiredCodes] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    // Verify any legacy pre-v2.2 draw codes so old expired entries from before the upgrade are clearly flagged
    draws.forEach((d) => {
      if (!d.code.startsWith('ms_')) {
        fetch(`/api/draws/${encodeURIComponent(d.code)}`)
          .then((res) => {
            if (active && res.status === 404) {
              setExpiredCodes((prev) => ({ ...prev, [d.code]: true }));
            }
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
    };
  }, [draws]);

  const handleRemoveFromHistory = (code: string) => {
    removeSavedDrawLocally(code);
    setDraws(getSavedDraws());
  };

  return (
    <div>
      <Navbar />

      <section className="ms-hero">
        <div className="ms-hero-inner">
          <h1>
            Mis <span className="ms-gradient-text">Sorteos Guardados</span>
          </h1>
          <p>
            Tus sorteos quedan blindados de forma permanente en la nube para que nunca desaparezcan
            ni cambien las asignaciones, aunque tu PC esté apagada.
          </p>
        </div>
      </section>

      <section className="ms-wizard-section">
        <div className="ms-wizard-container">
          {draws.length === 0 ? (
            <div className="ms-glass-card" style={{ textAlign: 'center', padding: '44px 24px' }}>
              <Gift size={42} color="#06B6D4" style={{ marginBottom: 12 }} />
              <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800 }}>
                Todavía no tienes sorteos guardados
              </h2>
              <p style={{ margin: '0 0 22px', color: 'var(--text-muted)' }}>
                Crea tu sorteo de Amigo Secreto Online permanente 24/7 en segundos.
              </p>
              <Link to="/es/amigo-secreto-online" className="ms-btn ms-btn-primary">
                <Plus size={18} />
                <span>Crear Amigo Secreto</span>
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {draws.map((d) => {
                const isImmortal = d.code.startsWith('ms_');
                const isExpired = Boolean(expiredCodes[d.code]);

                return (
                  <div
                    key={d.code}
                    className="ms-secret-box"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 14,
                      flexWrap: 'wrap',
                      opacity: isExpired ? 0.68 : 1,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 800 }}>
                          {d.groupName}
                        </h3>
                        {isImmortal && (
                          <span className="ms-status-pill done">
                            <ShieldCheck size={13} /> Permanente 24/7
                          </span>
                        )}
                        {isExpired && (
                          <span
                            className="ms-status-pill"
                            style={{
                              background: 'rgba(239, 68, 68, 0.16)',
                              color: '#f87171',
                            }}
                          >
                            Versión antigua expirada
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
                        Organizador: <strong>{d.organizer}</strong> · {d.participantCount}{' '}
                        participantes
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {!isExpired && (
                        <>
                          <Link
                            to={`/es/amigo-secreto-online/${d.code}/join`}
                            className="ms-btn ms-btn-light"
                            style={{ padding: '9px 14px', fontSize: 13.5 }}
                          >
                            <ExternalLink size={15} />
                            <span>Abrir sorteo</span>
                          </Link>
                          <Link
                            to={`/es/amigo-secreto-online/${d.code}/admin/${d.adminToken}`}
                            className="ms-btn ms-btn-primary"
                            style={{ padding: '9px 14px', fontSize: 13.5 }}
                          >
                            <Settings size={15} />
                            <span>Administrar</span>
                          </Link>
                        </>
                      )}
                      <button
                        type="button"
                        className="ms-btn ms-btn-light"
                        style={{ padding: '9px 12px', color: '#f87171' }}
                        title="Quitar del historial"
                        onClick={() => handleRemoveFromHistory(d.code)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};
