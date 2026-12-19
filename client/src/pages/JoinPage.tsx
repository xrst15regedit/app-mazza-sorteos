import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileDown,
  Gift,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { MazzaLogo, SparkleBadgeIcon } from '../components/Logo';
import { SlotMachine } from '../components/SlotMachine';
import { ConfettiCanvas } from '../components/ConfettiCanvas';
import {
  apiGetParticipantInvite,
  apiGetPublicDraw,
  apiGetSavedReceipt,
  apiRevealParticipant,
  apiUpdateWishlist,
  applyTheme,
  formatShortDate,
  getInitialTheme,
  getLocalReceiptsForDraw,
  LocalReceipt,
  PublicDraw,
  PublicParticipant,
  RevealResult,
  saveLocalReceipt,
  ThemeMode,
} from '../utils/api';
import { downloadDetailsImage } from '../utils/downloadCard';

type JoinStep = 'select' | 'ready' | 'revealed';

export const JoinPage: React.FC = () => {
  const { code = '', participantToken } = useParams<{
    code: string;
    participantToken?: string;
  }>();

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draw, setDraw] = useState<PublicDraw | null>(null);

  const [step, setStep] = useState<JoinStep>('select');
  const [pendingParticipant, setPendingParticipant] = useState<PublicParticipant | null>(null);
  const [confirmedParticipant, setConfirmedParticipant] = useState<PublicParticipant | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [revealResult, setRevealResult] = useState<RevealResult | null>(null);
  const [slotFinished, setSlotFinished] = useState(false);
  const [skipAnimation, setSkipAnimation] = useState(false);

  const [localReceipts, setLocalReceipts] = useState<LocalReceipt[]>([]);
  const [myWishlistText, setMyWishlistText] = useState('');
  const [savingWishlist, setSavingWishlist] = useState(false);
  const [wishlistSaved, setWishlistSaved] = useState(false);

  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadTipShown, setDownloadTipShown] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    setLocalReceipts(getLocalReceiptsForDraw(code));
  }, [code]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        if (participantToken) {
          const invite = await apiGetParticipantInvite(code, participantToken);
          if (!active) return;
          setDraw({
            code: invite.code,
            organizer: invite.organizer,
            groupName: invite.groupName,
            exchangeDate: invite.exchangeDate,
            budget: invite.budget,
            currency: invite.currency,
            location: invite.location,
            additionalMessage: invite.additionalMessage,
            createdAt: '',
            participants: [invite.participant],
          });
          setConfirmedParticipant(invite.participant);
          setStep('ready');
        } else {
          const data = await apiGetPublicDraw(code);
          if (!active) return;
          setDraw(data);
          setStep('select');
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar este sorteo.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [code, participantToken]);

  const handleConfirmIdentity = () => {
    if (!pendingParticipant) return;
    setConfirmedParticipant(pendingParticipant);
    setPendingParticipant(null);
    setError(null);
    setStep('ready');
  };

  const handleReveal = async () => {
    if (!draw || !confirmedParticipant || revealing) return;
    setRevealing(true);
    setError(null);
    try {
      const result = await apiRevealParticipant(
        draw.code,
        participantToken ? { participantToken } : { participantId: confirmedParticipant.id }
      );
      saveLocalReceipt({
        code: draw.code,
        participantId: result.participantId,
        participantName: result.participantName,
        receiptToken: result.receiptToken,
      });
      setLocalReceipts(getLocalReceiptsForDraw(draw.code));
      setRevealResult(result);
      setMyWishlistText(result.myWishlist || '');
      setSkipAnimation(false);
      setSlotFinished(false);
      setStep('revealed');
      setDraw((prev) =>
        prev
          ? {
              ...prev,
              participants: prev.participants.map((p) =>
                p.id === confirmedParticipant.id ? { ...p, revealed: true } : p
              ),
            }
          : prev
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo revelar tu Amigo Secreto. Quizá ya fue revelado.'
      );
    } finally {
      setRevealing(false);
    }
  };

  const handleOpenSavedReceipt = async (receipt: LocalReceipt) => {
    setError(null);
    try {
      const result = await apiGetSavedReceipt(code, {
        participantId: receipt.participantId,
        receiptToken: receipt.receiptToken,
      });
      setRevealResult(result);
      setMyWishlistText(result.myWishlist || '');
      setSkipAnimation(true);
      setSlotFinished(true);
      setStep('revealed');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Este comprobante ya no está activo porque el sorteo fue reiniciado.'
      );
    }
  };

  const handleSaveWishlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draw || !revealResult || savingWishlist) return;
    setSavingWishlist(true);
    setWishlistSaved(false);
    try {
      await apiUpdateWishlist(draw.code, {
        participantId: revealResult.participantId,
        receiptToken: revealResult.receiptToken,
        wishlist: myWishlistText,
      });
      setWishlistSaved(true);
      window.setTimeout(() => setWishlistSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar tus pistas de regalo.');
    } finally {
      setSavingWishlist(false);
    }
  };

  const handleSlotFinish = useCallback(() => {
    setSlotFinished(true);
  }, []);

  const triggerDownload = () => {
    if (!revealResult || !draw) return;
    downloadDetailsImage({
      groupName: draw.groupName,
      organizer: draw.organizer,
      participantName: revealResult.participantName,
      assignedToName: revealResult.assignedToName,
      assignedToWishlist: revealResult.assignedToWishlist,
      budget: draw.budget,
      currency: draw.currency,
      exchangeDate: draw.exchangeDate,
      location: draw.location,
      additionalMessage: draw.additionalMessage,
    });
  };

  const handleDownloadClick = () => {
    if (!downloadTipShown) {
      setShowDownloadModal(true);
      setDownloadTipShown(true);
    } else {
      triggerDownload();
    }
  };

  return (
    <div className="ms-join-page">
      <ConfettiCanvas active={step === 'revealed' && slotFinished && !skipAnimation} />

      {/* Top Bar with MazzaSorteos Logo & Theme Switcher */}
      <div className="ms-join-topbar">
        <Link to="/es/amigo-secreto-online" className="ms-brand-link" aria-label="MazzaSorteos">
          <MazzaLogo size="md" />
        </Link>

        <button
          type="button"
          className="ms-theme-toggle"
          onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        >
          {theme === 'dark' ? <Sun size={15} color="#FBBF24" /> : <Moon size={15} />}
          <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
        </button>
      </div>

      <div className="ms-join-stack">
        {loading && (
          <div className="ms-secret-box" style={{ textAlign: 'center', padding: '40px 24px' }}>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 15.5 }}>
              Cargando sorteo secreto...
            </p>
          </div>
        )}

        {!loading && error && !draw && (
          <div className="ms-secret-box" style={{ textAlign: 'center' }}>
            <AlertCircle size={40} color="#06B6D4" style={{ marginBottom: 12 }} />
            <h2 className="ms-join-card-title">Sorteo no encontrado</h2>
            <p className="ms-join-card-sub">{error}</p>
            <Link to="/es/amigo-secreto-online" className="ms-btn ms-btn-primary ms-btn-full">
              Crear mi propio Amigo Secreto
            </Link>
          </div>
        )}

        {!loading && draw && (
          <>
            {/* Event Header Card */}
            <div className="ms-secret-box">
              <h1>{draw.groupName}</h1>
              <p className="ms-organizer-line">
                <span className="ms-organizer-label">Organizador: </span>
                <strong>{draw.organizer}</strong>
                {draw.budget ? ` · ${draw.currency || 'S/'} ${draw.budget}` : ''}
              </p>
            </div>

            {/* Saved Receipt Banner on this device */}
            {step === 'select' && localReceipts.length > 0 && (
              <div
                className="ms-secret-box"
                style={{
                  borderColor: 'rgba(16, 185, 129, 0.4)',
                  padding: '16px 20px',
                }}
              >
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: 'var(--accent-emerald)',
                    marginBottom: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Sparkles size={15} />
                  <span>Resultado guardado en este dispositivo</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {localReceipts.map((r) => (
                    <button
                      key={r.participantId}
                      type="button"
                      className="ms-btn ms-btn-light"
                      style={{ padding: '8px 13px', fontSize: 13.5 }}
                      onClick={() => handleOpenSavedReceipt(r)}
                    >
                      <Eye size={15} />
                      <span>Ver mi Amigo Secreto ({r.participantName})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* State 1: Participant Selector */}
            {step === 'select' && (
              <div className="ms-secret-box">
                <h2 className="ms-join-card-title">¿Quién eres tú?</h2>
                <p className="ms-join-card-sub">Selecciona tu nombre de la lista para continuar</p>

                {error && (
                  <div className="ms-alert ms-alert-error">
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{error}</span>
                  </div>
                )}

                <ul className="ms-participant-list">
                  {draw.participants.map((p) => (
                    <li key={p.id}>
                      {p.revealed ? (
                        <div
                          className="ms-participant-row claimed"
                          title="Este participante ya reveló su Amigo Secreto"
                        >
                          <span>{p.name}</span>
                          <CheckCircle2 size={22} color="#10B981" />
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="ms-participant-row selectable"
                          onClick={() => setPendingParticipant(p)}
                        >
                          <span>{p.name}</span>
                          <ChevronRight size={20} color="var(--text-muted)" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* State 3: Ready to Reveal */}
            {step === 'ready' && confirmedParticipant && (
              <div className="ms-secret-box">
                <h2 className="ms-join-card-title">¡Hola, {confirmedParticipant.name}!</h2>
                <p className="ms-join-card-sub">
                  {confirmedParticipant.revealed
                    ? 'Este nombre ya reveló su Amigo Secreto anteriormente.'
                    : 'Toca el botón para girar la ruleta secreta y descubrir a quién le regalas...'}
                </p>

                {error && (
                  <div className="ms-alert ms-alert-error">
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{error}</span>
                  </div>
                )}

                {confirmedParticipant.revealed ? (
                  <div>
                    <div className="ms-alert ms-alert-info">
                      <span>
                        Por seguridad anti-trampas, este enlace solo se puede abrir una vez. Si
                        olvidaste quién te tocó, pídele a <strong>{draw.organizer}</strong> que te
                        desbloquee desde su Panel del Organizador.
                      </span>
                    </div>
                    {(() => {
                      const match = localReceipts.find(
                        (r) => r.participantId === confirmedParticipant.id
                      );
                      if (!match) return null;
                      return (
                        <button
                          type="button"
                          className="ms-btn ms-btn-primary ms-btn-full"
                          onClick={() => handleOpenSavedReceipt(match)}
                        >
                          <Eye size={17} />
                          <span>Abrir mi resultado guardado en este dispositivo</span>
                        </button>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="ms-reveal-btn-wrap">
                    <button
                      type="button"
                      className="ms-reveal-cta"
                      onClick={handleReveal}
                      disabled={revealing}
                    >
                      {revealing ? 'Girando sorteo...' : '¡Revelar mi Amigo Secreto!'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* State 4: Revealed (Slot Machine + Confetti + Details + Wishlist + HD Card) */}
            {step === 'revealed' && revealResult && (
              <>
                <div className="ms-secret-box">
                  <h2 className="ms-join-card-title">¡Hola, {revealResult.participantName}!</h2>
                  <p className="ms-join-card-sub">
                    {slotFinished
                      ? '¡Shhh... es un secreto! Te toca hacerle el regalo a:'
                      : 'Descubriendo tu Amigo Secreto...'}
                  </p>

                  {skipAnimation ? (
                    <div className="ms-slot-machine">
                      <div className="ms-slot-item">{revealResult.assignedToName}</div>
                    </div>
                  ) : (
                    <SlotMachine
                      names={revealResult.allNames}
                      winner={revealResult.assignedToName}
                      onFinish={handleSlotFinish}
                    />
                  )}

                  {slotFinished && (
                    <div className="ms-details-reveal">
                      {/* Assigned friend's wishlist hints if available */}
                      <div
                        className="ms-detail-message"
                        style={{
                          borderColor: 'rgba(16, 185, 129, 0.35)',
                          background: 'rgba(16, 185, 129, 0.09)',
                        }}
                      >
                        <div
                          className="ms-detail-message-title"
                          style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10B981' }}
                        >
                          <Gift size={16} />
                          <span>Pistas de regalo de {revealResult.assignedToName}:</span>
                        </div>
                        <div className="ms-detail-message-body">
                          {revealResult.assignedToWishlist
                            ? revealResult.assignedToWishlist
                            : `${revealResult.assignedToName} aún no ha dejado pistas de regalo. ¡Puedes volver a revisar desde este dispositivo más tarde!`}
                        </div>
                      </div>

                      {draw.budget && (
                        <div className="ms-detail-pill">
                          <span className="ms-detail-pill-label">Presupuesto para Regalos:</span>
                          <span className="ms-detail-pill-value">
                            {draw.currency || 'S/'} {draw.budget}
                          </span>
                        </div>
                      )}

                      {draw.exchangeDate && (
                        <div className="ms-detail-pill">
                          <span className="ms-detail-pill-label">Fecha de Intercambio:</span>
                          <span className="ms-detail-pill-value">
                            {formatShortDate(draw.exchangeDate)}
                          </span>
                        </div>
                      )}

                      {draw.location && (
                        <div className="ms-detail-pill">
                          <span className="ms-detail-pill-label">Lugar / Modalidad:</span>
                          <span className="ms-detail-pill-value">{draw.location}</span>
                        </div>
                      )}

                      {draw.additionalMessage && (
                        <div className="ms-detail-message">
                          <div className="ms-detail-message-title">Nota del Organizador:</div>
                          <div className="ms-detail-message-body">{draw.additionalMessage}</div>
                        </div>
                      )}

                      <button
                        type="button"
                        className="ms-btn ms-btn-primary ms-btn-full"
                        style={{ marginTop: 6 }}
                        onClick={handleDownloadClick}
                      >
                        <FileDown size={18} />
                        <span>Descargar tarjeta HD en imagen</span>
                      </button>

                      {!participantToken && (
                        <button
                          type="button"
                          className="ms-btn-link-back"
                          onClick={() => {
                            apiGetPublicDraw(code)
                              .then((d) => setDraw(d))
                              .catch(() => {});
                            setStep('select');
                          }}
                        >
                          ← Volver a la lista de participantes
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* My Own Gift Hints / Wishlist Card */}
                {slotFinished && (
                  <div className="ms-secret-box">
                    <h3 style={{ margin: '0 0 6px', fontSize: 17.5, fontWeight: 800 }}>
                      🎁 Tus propias pistas de regalo
                    </h3>
                    <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--text-muted)' }}>
                      Escribe qué te gustaría recibir (talla, colores, ideas) para ayudar de forma
                      anónima a la persona a la que le tocaste:
                    </p>
                    <form onSubmit={handleSaveWishlist}>
                      <textarea
                        className="ms-textarea"
                        style={{ minHeight: 78, marginTop: 0, marginBottom: 10 }}
                        maxLength={300}
                        placeholder="Ej: Polo talla M, audífonos Bluetooth, libros de ficción o chocolates..."
                        value={myWishlistText}
                        onChange={(e) => setMyWishlistText(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="ms-btn ms-btn-green ms-btn-full"
                        style={{ padding: '11px 18px', fontSize: 14.5 }}
                        disabled={savingWishlist}
                      >
                        {wishlistSaved ? (
                          <>
                            <Check size={17} />
                            <span>¡Tus pistas fueron guardadas!</span>
                          </>
                        ) : (
                          <span>
                            {savingWishlist ? 'Guardando...' : 'Guardar mis pistas de regalo'}
                          </span>
                        )}
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}

            {/* Promo Link Below Card */}
            <div style={{ textAlign: 'center' }}>
              <Link to="/es/amigo-secreto-online" className="ms-join-promo-link">
                <SparkleBadgeIcon size={18} />
                <span>Organiza tu propio Amigo Secreto en MazzaSorteos</span>
              </Link>
            </div>
          </>
        )}
      </div>

      {/* State 2: Anti-Cheat Confirmation Modal */}
      {pendingParticipant && (
        <div className="ms-modal-backdrop" onClick={() => setPendingParticipant(null)}>
          <div className="ms-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Confirma que eres tú</h3>
            <p>
              Este enlace es de un solo uso por persona. Si revelas el nombre de otro participante,
              arruinarás el sorteo y tendrá que repetirse.
            </p>
            <button
              type="button"
              className="ms-btn ms-btn-green ms-btn-full"
              style={{ height: 52, fontSize: 17 }}
              onClick={handleConfirmIdentity}
            >
              Sí, soy {pendingParticipant.name}
            </button>
            <button
              type="button"
              className="ms-btn-link-back"
              onClick={() => setPendingParticipant(null)}
            >
              Regresar
            </button>
          </div>
        </div>
      )}

      {/* Download Details Modal */}
      {showDownloadModal && (
        <div className="ms-modal-backdrop" onClick={() => setShowDownloadModal(false)}>
          <div className="ms-modal ms-modal-centered" onClick={(e) => e.stopPropagation()}>
            <div style={{ marginBottom: 14, display: 'inline-flex', color: '#38BDF8' }}>
              <FileDown size={52} strokeWidth={2.2} />
            </div>
            <h3>¡Guarda tu tarjeta secreta!</h3>
            <p>
              Descargaremos una imagen HD con el nombre de tu Amigo Secreto, presupuesto, fecha y
              pistas del evento para que la tengas en tu galería.
            </p>
            <button
              type="button"
              className="ms-btn ms-btn-primary"
              style={{ minWidth: 180 }}
              onClick={() => {
                setShowDownloadModal(false);
                triggerDownload();
              }}
            >
              Descargar ahora
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
