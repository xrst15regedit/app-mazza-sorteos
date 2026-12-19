import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Gift,
  MessageCircle,
  QrCode,
  RefreshCw,
  Repeat,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { QrCodeBox } from '../components/QrCodeBox';
import {
  AdminDraw,
  apiDeleteDraw,
  apiGetAdminDraw,
  apiReshuffleDraw,
  apiUnlockParticipant,
  buildJoinUrl,
  buildParticipantUrl,
  buildWhatsAppShareUrl,
  formatShortDate,
  removeSavedDrawLocally,
  saveDrawLocally,
} from '../utils/api';

export const AdminPage: React.FC = () => {
  const { code = '', adminToken = '' } = useParams<{ code: string; adminToken: string }>();
  const navigate = useNavigate();

  const [draw, setDraw] = useState<AdminDraw | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  const fetchDraw = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiGetAdminDraw(code, adminToken);
      setDraw(data);
      saveDrawLocally(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el panel del organizador.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDraw();
  }, [code, adminToken]);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleUnlock = async (participantId: string, name: string) => {
    setBusyAction(participantId);
    setFeedback(null);
    try {
      const updated = await apiUnlockParticipant(code, adminToken, participantId);
      setDraw(updated);
      setFeedback(`Se desbloqueó el acceso de ${name}. Ya puede volver a revelar su Amigo Secreto.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo desbloquear.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleReshuffle = async () => {
    if (
      !window.confirm(
        '¿Seguro que quieres volver a sortear? Se generarán nuevas asignaciones secretas y todos los participantes deberán revelar nuevamente.'
      )
    ) {
      return;
    }
    setBusyAction('reshuffle');
    setFeedback(null);
    try {
      const updated = await apiReshuffleDraw(code, adminToken);
      setDraw(updated);
      setFeedback('¡Sorteo regenerado con éxito! Todos los participantes fueron reiniciados.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo repetir el sorteo.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        '¿Seguro que deseas eliminar este sorteo permanentemente? Los enlaces dejarán de funcionar.'
      )
    ) {
      return;
    }
    setBusyAction('delete');
    try {
      await apiDeleteDraw(code, adminToken);
      removeSavedDrawLocally(code);
      navigate('/mis-sorteos');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el sorteo.');
      setBusyAction(null);
    }
  };

  const joinUrl = buildJoinUrl(code);
  const revealedCount = draw ? draw.participants.filter((p) => p.revealed).length : 0;

  return (
    <div>
      <Navbar />

      <section className="ms-hero">
        <div className="ms-hero-inner">
          <h1>
            Panel del <span className="ms-gradient-text">Organizador</span>
          </h1>
          <p>
            Monitorea en vivo quiénes ya descubrieron su Amigo Secreto, comparte enlaces o código QR
            y gestiona el grupo sin arruinar el secreto.
          </p>
        </div>
      </section>

      <section className="ms-wizard-section">
        <div className="ms-wizard-container">
          {loading && <p style={{ color: 'var(--text-muted)' }}>Cargando datos del sorteo...</p>}

          {!loading && error && (
            <div className="ms-alert ms-alert-error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div className="ms-alert ms-alert-success">
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{feedback}</span>
            </div>
          )}

          {!loading && draw && (
            <>
              {/* Overview & Share Card */}
              <div className="ms-secret-box" style={{ marginBottom: 18 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <h2 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800 }}>
                      {draw.groupName}
                    </h2>
                    <p className="ms-organizer-line">
                      <span className="ms-organizer-label">Organizador: </span>
                      <strong>{draw.organizer}</strong>
                      {draw.budget ? ` · ${draw.currency || 'S/'} ${draw.budget}` : ''}
                      {draw.exchangeDate ? ` · ${formatShortDate(draw.exchangeDate)}` : ''}
                      {draw.location ? ` · ${draw.location}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ms-btn ms-btn-light"
                    onClick={fetchDraw}
                    title="Actualizar estado"
                  >
                    <RefreshCw size={15} />
                    <span>Actualizar</span>
                  </button>
                </div>

                {/* Progress bar */}
                <div style={{ marginBottom: 18 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13.5,
                      fontWeight: 700,
                      marginBottom: 6,
                    }}
                  >
                    <span>Progreso de revelaciones</span>
                    <span style={{ color: 'var(--accent-emerald)' }}>
                      {revealedCount} de {draw.participants.length} revelados
                    </span>
                  </div>
                  <div
                    style={{
                      height: 9,
                      borderRadius: 99,
                      background: 'var(--bg-pill)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${
                          draw.participants.length > 0
                            ? (revealedCount / draw.participants.length) * 100
                            : 0
                        }%`,
                        background: 'var(--accent-gradient)',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>

                <label className="ms-field-label">Enlace grupal para compartir</label>
                <div className="ms-share-link-box">
                  <input
                    type="text"
                    readOnly
                    className="ms-share-link-input"
                    value={joinUrl}
                    onFocus={(e) => e.currentTarget.select()}
                  />
                  <button
                    type="button"
                    className="ms-btn ms-btn-light"
                    onClick={() => copyText(joinUrl, 'group-link')}
                  >
                    {copiedId === 'group-link' ? <Check size={15} /> : <Copy size={15} />}
                    <span>{copiedId === 'group-link' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>

                <div className="ms-share-actions-grid">
                  <a
                    href={buildWhatsAppShareUrl(joinUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ms-btn ms-btn-green"
                  >
                    <MessageCircle size={18} />
                    <span>Compartir en WhatsApp</span>
                  </a>
                  <Link
                    to={`/es/amigo-secreto-online/${draw.code}/join`}
                    className="ms-btn ms-btn-dark"
                  >
                    <ExternalLink size={17} />
                    <span>Ver página del sorteo</span>
                  </Link>
                </div>

                <button
                  type="button"
                  className="ms-btn ms-btn-light ms-btn-full"
                  onClick={() => setShowQr((v) => !v)}
                >
                  <QrCode size={16} />
                  <span>{showQr ? 'Ocultar Código QR' : 'Mostrar Código QR del sorteo'}</span>
                </button>

                {showQr && <QrCodeBox url={joinUrl} title={draw.groupName} />}
              </div>

              {/* Participant status list */}
              <div className="ms-secret-box" style={{ marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 800 }}>
                  Estado de los participantes
                </h3>
                <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--text-muted)' }}>
                  Las asignaciones permanecen ocultas incluso para ti como organizador, garantizando
                  un sorteo 100% secreto.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {draw.participants.map((p) => {
                    const pUrl = buildParticipantUrl(draw.code, p.token);
                    const pMsg = `¡Hola ${p.name}! Shhh... es un secreto! Descubre a quién debes hacerle el regalo en "${draw.groupName}" aquí: ${pUrl}`;
                    return (
                      <div
                        key={p.id}
                        style={{
                          border: '1px solid var(--border-card)',
                          background: 'var(--bg-input)',
                          borderRadius: 12,
                          padding: '12px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 15.5 }}>{p.name}</strong>
                            {p.revealed ? (
                              <span className="ms-status-pill done">
                                <CheckCircle2 size={13} /> Revelado
                              </span>
                            ) : (
                              <span className="ms-status-pill pending">
                                <Clock size={13} /> Pendiente
                              </span>
                            )}
                            {p.wishlist && (
                              <span
                                className="ms-status-pill"
                                style={{
                                  background: 'rgba(6, 182, 212, 0.14)',
                                  color: 'var(--accent-cyan)',
                                }}
                                title={`Pistas: ${p.wishlist}`}
                              >
                                <Gift size={12} /> Dejó pistas
                              </span>
                            )}
                          </div>
                          {p.exclusions.length > 0 && (
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                              Exclusiones: {p.exclusions.join(', ')}
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {!p.revealed ? (
                            <>
                              <a
                                href={buildWhatsAppShareUrl(pUrl, pMsg)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ms-btn ms-btn-green"
                                style={{ padding: '7px 12px', fontSize: 12.5 }}
                              >
                                <MessageCircle size={14} />
                                <span>Enviar WA</span>
                              </a>
                              <button
                                type="button"
                                className="ms-btn ms-btn-light"
                                style={{ padding: '7px 12px', fontSize: 12.5 }}
                                onClick={() => copyText(pUrl, p.id)}
                              >
                                {copiedId === p.id ? <Check size={14} /> : <Copy size={14} />}
                                <span>{copiedId === p.id ? 'Copiado' : 'Link privado'}</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="ms-btn ms-btn-light"
                              style={{ padding: '7px 12px', fontSize: 12.5 }}
                              disabled={busyAction === p.id}
                              onClick={() => handleUnlock(p.id, p.name)}
                            >
                              <RotateCcw size={14} />
                              <span>Desbloquear</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Management actions */}
              <div className="ms-secret-box">
                <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 800 }}>
                  Gestión avanzada
                </h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="ms-btn ms-btn-outline"
                    style={{ fontSize: 13.5, padding: '10px 15px' }}
                    disabled={busyAction === 'reshuffle'}
                    onClick={handleReshuffle}
                  >
                    <RefreshCw size={15} />
                    <span>Volver a sortear todos</span>
                  </button>

                  <button
                    type="button"
                    className="ms-btn ms-btn-light"
                    style={{ fontSize: 13.5, padding: '10px 15px' }}
                    onClick={() =>
                      navigate('/es/amigo-secreto-online', {
                        state: {
                          repeatParticipants: draw.participants.map((p) => p.name),
                          repeatOrganizer: draw.organizer,
                        },
                      })
                    }
                  >
                    <Repeat size={15} />
                    <span>Duplicar lista en nuevo sorteo</span>
                  </button>

                  <button
                    type="button"
                    className="ms-btn ms-btn-light"
                    style={{ fontSize: 13.5, padding: '10px 15px', color: '#f87171' }}
                    disabled={busyAction === 'delete'}
                    onClick={handleDelete}
                  >
                    <Trash2 size={15} />
                    <span>Eliminar sorteo</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};
