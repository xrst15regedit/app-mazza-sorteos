import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Copy,
  ExternalLink,
  Gift,
  Mail,
  MessageCircle,
  Plus,
  QrCode,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { LandingInfo } from '../components/LandingInfo';
import { QrCodeBox } from '../components/QrCodeBox';
import {
  AdminDraw,
  apiCreateDraw,
  apiValidateExclusions,
  buildAdminUrl,
  buildJoinUrl,
  buildParticipantUrl,
  buildWhatsAppShareUrl,
  formatShortDate,
  saveDrawLocally,
} from '../utils/api';

type WizardStep = 1 | 2 | 3 | 4;

const currentYear = new Date().getFullYear();

const GROUP_CHIPS = [
  `Amigo Secreto ${currentYear}`,
  `Intercambio Navidad ${currentYear}`,
  `Amigo Secreto Familia`,
  `Intercambio Oficina`,
];

const DATE_CHIPS = [
  { label: '24 Dic', value: `${currentYear}-12-24` },
  { label: '25 Dic', value: `${currentYear}-12-25` },
  { label: '31 Dic', value: `${currentYear}-12-31` },
  { label: '6 Ene', value: `${currentYear + 1}-01-06` },
];

const CURRENCIES = [
  { value: 'S/', label: 'S/ (Soles)' },
  { value: '$', label: '$ (Dólares)' },
  { value: '€', label: '€ (Euros)' },
  { value: 'MX$', label: 'MX$ (Pesos MX)' },
  { value: 'COP$', label: 'COP$ (Pesos CO)' },
  { value: 'CLP$', label: 'CLP$ (Pesos CL)' },
  { value: 'ARS$', label: 'ARS$ (Pesos AR)' },
];

export const HomePage: React.FC = () => {
  const location = useLocation();
  const formTopRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [step, setStep] = useState<WizardStep>(1);
  const [names, setNames] = useState<string[]>(['', '', '']);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [showExclusions, setShowExclusions] = useState(false);
  const [expandedParticipant, setExpandedParticipant] = useState<string | null>(null);
  const [exclusions, setExclusions] = useState<Record<string, string[]>>({});

  const [organizer, setOrganizer] = useState('');
  const [groupName, setGroupName] = useState('');
  const [exchangeDate, setExchangeDate] = useState('');
  const [currency, setCurrency] = useState('S/');
  const [budget, setBudget] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [hasAdditionalMsg, setHasAdditionalMsg] = useState(false);
  const [additionalMessage, setAdditionalMessage] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdDraw, setCreatedDraw] = useState<AdminDraw | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showIndividualLinks, setShowIndividualLinks] = useState(false);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    const state = location.state as {
      repeatParticipants?: string[];
      repeatOrganizer?: string;
    } | null;
    if (state?.repeatParticipants && state.repeatParticipants.length >= 3) {
      setNames(state.repeatParticipants);
      if (state.repeatOrganizer) setOrganizer(state.repeatOrganizer);
      setStep(1);
      setCreatedDraw(null);
      setExclusions({});
      setShowExclusions(false);
    }
  }, [location.state]);

  const cleanParticipants = names.map((n) => n.trim()).filter(Boolean);

  const scrollToForm = () => {
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNameChange = (idx: number, val: string) => {
    setError(null);
    setNames((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const addParticipantInput = (focusNew = true) => {
    setNames((prev) => {
      const next = [...prev, ''];
      if (focusNew) {
        window.setTimeout(() => {
          inputRefs.current[next.length - 1]?.focus();
        }, 20);
      }
      return next;
    });
  };

  const removeParticipantInput = (idx: number) => {
    if (names.length <= 3) return;
    setNames((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleInputKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (idx < names.length - 1) {
        inputRefs.current[idx + 1]?.focus();
      } else {
        addParticipantInput(true);
      }
    }
  };

  const handleApplyBulkList = () => {
    const parsed = bulkText
      .split(/[\n,;]+/)
      .map((line) =>
        line
          .replace(/^\s*[\d]+[.)\-:]+\s*/, '')
          .replace(/^\s*[-•*]+\s*/, '')
          .trim()
      )
      .filter(Boolean);

    if (parsed.length === 0) {
      setShowBulkModal(false);
      return;
    }

    const existingFilled = names.map((n) => n.trim()).filter(Boolean);
    const merged = [...existingFilled];
    for (const item of parsed) {
      if (!merged.some((m) => m.toLowerCase() === item.toLowerCase())) {
        merged.push(item);
      }
    }
    while (merged.length < 3) merged.push('');
    setNames(merged);
    setBulkText('');
    setShowBulkModal(false);
    setError(null);
  };

  const goToStep2 = () => {
    setError(null);
    if (cleanParticipants.length < 3) {
      setError('Debes ingresar al menos 3 participantes para continuar.');
      return;
    }
    const seen = new Set<string>();
    for (const p of cleanParticipants) {
      const lower = p.toLowerCase();
      if (seen.has(lower)) {
        setError(`El nombre "${p}" está repetido. Usa un nombre distinto para cada persona.`);
        return;
      }
      seen.add(lower);
    }

    const validSet = new Set(cleanParticipants);
    const cleanedExclusions: Record<string, string[]> = {};
    for (const p of cleanParticipants) {
      cleanedExclusions[p] = (exclusions[p] || []).filter((ex) => ex !== p && validSet.has(ex));
    }
    setExclusions(cleanedExclusions);
    setStep(2);
    scrollToForm();
  };

  const toggleExclusion = (giver: string, receiver: string) => {
    setError(null);
    setExclusions((prev) => {
      const current = prev[giver] || [];
      const exists = current.includes(receiver);
      const maxAllowed = Math.max(1, cleanParticipants.length - 2);
      if (!exists && current.length >= maxAllowed) {
        setError(
          `En un grupo de ${cleanParticipants.length} personas, cada participante puede excluir como máximo a ${maxAllowed}.`
        );
        return prev;
      }
      const nextList = exists ? current.filter((n) => n !== receiver) : [...current, receiver];
      return { ...prev, [giver]: nextList };
    });
  };

  const goToStep3 = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const check = await apiValidateExclusions(cleanParticipants, exclusions);
      if (!check.valid) {
        setError(
          check.message ||
            'No es posible completar el sorteo con estas exclusiones. Quita alguna e intenta de nuevo.'
        );
        return;
      }
      setStep(3);
      scrollToForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al validar exclusiones.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!organizer.trim()) {
      setError('Por favor ingresa el nombre del organizador.');
      return;
    }

    setSubmitting(true);
    try {
      const draw = await apiCreateDraw({
        participants: cleanParticipants,
        exclusions,
        organizer: organizer.trim(),
        groupName: groupName.trim() || `Amigo Secreto ${currentYear}`,
        exchangeDate,
        budget: budget.trim(),
        currency,
        location: eventLocation.trim(),
        additionalMessage: hasAdditionalMsg ? additionalMessage.trim() : '',
      });
      saveDrawLocally(draw);
      setCreatedDraw(draw);
      setStep(4);
      scrollToForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el sorteo.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const resetWizard = () => {
    setStep(1);
    setNames(['', '', '']);
    setExclusions({});
    setShowExclusions(false);
    setExpandedParticipant(null);
    setOrganizer('');
    setGroupName('');
    setExchangeDate('');
    setBudget('');
    setEventLocation('');
    setHasAdditionalMsg(false);
    setAdditionalMessage('');
    setCreatedDraw(null);
    setShowQr(false);
    setError(null);
    scrollToForm();
  };

  return (
    <div>
      <Navbar />

      {/* Hero Banner */}
      <section className="ms-hero">
        <div className="ms-hero-inner">
          <div className="ms-hero-badge">
            <Sparkles size={15} />
            <span>PLATAFORMA DE SORTEOS INTELIGENTES</span>
          </div>
          <h1>
            Organiza tu <span className="ms-gradient-text">Amigo Secreto Online</span>
          </h1>
          <p>
            Crea intercambios de regalos automáticos, sin trampas, con listas de deseos y listos
            para abrir en cualquier celular por WhatsApp o código QR.
          </p>
        </div>
      </section>

      {/* Main Wizard Section */}
      <section className="ms-wizard-section" ref={formTopRef}>
        <div className="ms-wizard-container">
          {/* Visual Stepper */}
          <div className="ms-stepper" aria-label="Progreso del sorteo">
            {[
              { n: 1, label: 'Participantes' },
              { n: 2, label: 'Exclusiones' },
              { n: 3, label: 'Detalles' },
              { n: 4, label: 'Compartir' },
            ].map((s) => (
              <div
                key={s.n}
                className={`ms-step-pill ${
                  step === s.n ? 'active' : step > s.n ? 'done' : ''
                }`}
              >
                <span className="ms-step-num">{step > s.n ? '✓' : s.n}</span>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className="ms-glass-card">
            {error && (
              <div className="ms-alert ms-alert-error" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {/* ==================== STEP 1 ==================== */}
            {step === 1 && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <h2 className="ms-wizard-heading" style={{ margin: 0 }}>
                    Agrega los participantes
                  </h2>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: 'var(--accent-cyan)',
                      background: 'var(--bg-pill)',
                      padding: '4px 11px',
                      borderRadius: 999,
                    }}
                  >
                    {cleanParticipants.length} listos
                  </span>
                </div>

                {names.map((val, idx) => (
                  <div className="ms-input-group" key={idx}>
                    <input
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      className={`ms-input ${names.length > 3 ? 'ms-input-with-remove' : ''}`}
                      placeholder={`Participante ${idx + 1}`}
                      value={val}
                      onChange={(e) => handleNameChange(idx, e.target.value)}
                      onKeyDown={(e) => handleInputKeyDown(idx, e)}
                      aria-label={`Participante ${idx + 1}`}
                    />
                    {names.length > 3 && (
                      <button
                        type="button"
                        className="ms-remove-btn"
                        onClick={() => removeParticipantInput(idx)}
                        aria-label={`Eliminar participante ${idx + 1}`}
                        title="Eliminar"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                ))}

                <div className="ms-add-row">
                  <div className="ms-add-left">
                    <button
                      type="button"
                      className="ms-add-btn"
                      onClick={() => addParticipantInput(true)}
                    >
                      <Plus size={17} />
                      <span>Agregar otro</span>
                    </button>
                    <span className="ms-add-hint">(o presiona Enter)</span>
                  </div>

                  <button
                    type="button"
                    className="ms-add-btn"
                    onClick={() => setShowBulkModal(true)}
                    title="Pegar una lista de nombres de WhatsApp"
                  >
                    <ClipboardPaste size={16} />
                    <span>Pegar lista rápida</span>
                  </button>
                </div>

                <button
                  type="button"
                  className="ms-btn ms-btn-primary ms-btn-full"
                  onClick={goToStep2}
                >
                  Continuar al Paso 2 →
                </button>
              </div>
            )}

            {/* ==================== STEP 2 ==================== */}
            {step === 2 && (
              <div>
                <h2 className="ms-wizard-heading">¿Deseas configurar exclusiones?</h2>
                <p className="ms-wizard-sub">
                  Una exclusión evita que un participante le regale a cierta persona (por ejemplo,
                  parejas o el mismo amigo del año pasado).
                </p>

                {!showExclusions ? (
                  <button
                    type="button"
                    className="ms-btn ms-btn-outline ms-btn-full"
                    style={{ marginBottom: 14 }}
                    onClick={() => setShowExclusions(true)}
                  >
                    Configurar exclusiones opcionales
                  </button>
                ) : (
                  <div className="ms-exclusion-list">
                    {cleanParticipants.map((giver) => {
                      const isOpen = expandedParticipant === giver;
                      const giverExclusions = exclusions[giver] || [];
                      const others = cleanParticipants.filter((p) => p !== giver);

                      return (
                        <div className="ms-exclusion-card" key={giver}>
                          <button
                            type="button"
                            className="ms-exclusion-header"
                            onClick={() => setExpandedParticipant(isOpen ? null : giver)}
                            aria-expanded={isOpen}
                          >
                            <span className="ms-exclusion-name-wrap">
                              <Gift size={19} color="#06B6D4" />
                              <span>{giver}</span>
                            </span>
                            <span className="ms-exclusion-right">
                              <span
                                className={`ms-exclusion-badge ${
                                  giverExclusions.length > 0 ? 'has-exclusions' : ''
                                }`}
                              >
                                {giverExclusions.length === 0
                                  ? 'Sin exclusiones'
                                  : giverExclusions.length === 1
                                  ? '1 exclusión'
                                  : `${giverExclusions.length} exclusiones`}
                              </span>
                              {isOpen ? <ChevronUp size={19} /> : <ChevronDown size={19} />}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="ms-exclusion-body">
                              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                Marca a quiénes <strong>NO</strong> le puede regalar {giver}:
                              </span>
                              {others.map((receiver) => {
                                const checked = giverExclusions.includes(receiver);
                                return (
                                  <label className="ms-checkbox-row" key={receiver}>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleExclusion(giver, receiver)}
                                    />
                                    <span>{receiver}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  className="ms-btn ms-btn-primary ms-btn-full"
                  onClick={goToStep3}
                  disabled={submitting}
                >
                  {submitting ? 'Verificando combinaciones...' : 'Continuar al Paso 3 →'}
                </button>

                <button
                  type="button"
                  className="ms-btn-link-back"
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                >
                  ← Regresar a participantes
                </button>
              </div>
            )}

            {/* ==================== STEP 3 ==================== */}
            {step === 3 && (
              <form onSubmit={handleCreateDraw}>
                <h2 className="ms-wizard-heading">Detalles de tu Amigo Secreto</h2>

                <div className="ms-field-block">
                  <label className="ms-field-label" htmlFor="ms-organizer">
                    Organizador *
                  </label>
                  <input
                    id="ms-organizer"
                    type="text"
                    className="ms-input"
                    placeholder="Ej: Fabián, Elena, Mi Empresa"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    autoFocus
                  />
                  <span className="ms-field-helper">Tu nombre o el nombre de tu grupo/empresa</span>
                </div>

                <div className="ms-field-block">
                  <label className="ms-field-label" htmlFor="ms-group">
                    Nombre del Evento / Grupo
                  </label>
                  <input
                    id="ms-group"
                    type="text"
                    className="ms-input"
                    placeholder={`Amigo Secreto ${currentYear}`}
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                  />
                  <div className="ms-chips">
                    {GROUP_CHIPS.map((chip) => (
                      <button
                        type="button"
                        key={chip}
                        className={`ms-chip ${groupName === chip ? 'active' : ''}`}
                        onClick={() => setGroupName(chip)}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ms-field-block">
                  <label className="ms-field-label" htmlFor="ms-date">
                    Fecha de Intercambio de Regalos
                  </label>
                  <input
                    id="ms-date"
                    type="date"
                    className="ms-input"
                    value={exchangeDate}
                    onChange={(e) => setExchangeDate(e.target.value)}
                  />
                  <div className="ms-chips">
                    {DATE_CHIPS.map((chip) => (
                      <button
                        type="button"
                        key={chip.label}
                        className={`ms-chip ${exchangeDate === chip.value ? 'active' : ''}`}
                        onClick={() => setExchangeDate(chip.value)}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ms-field-block">
                  <label className="ms-field-label" htmlFor="ms-budget">
                    Moneda y Presupuesto Sugerido
                  </label>
                  <div className="ms-field-grid-2">
                    <select
                      aria-label="Moneda"
                      className="ms-input"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      id="ms-budget"
                      type="number"
                      min="0"
                      step="any"
                      className="ms-input"
                      placeholder="Ej: 50"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                    />
                  </div>
                </div>

                <div className="ms-field-block">
                  <label className="ms-field-label" htmlFor="ms-location">
                    Lugar o Modalidad (opcional)
                  </label>
                  <input
                    id="ms-location"
                    type="text"
                    className="ms-input"
                    placeholder="Ej: Cena navideña, Oficina central o Envío por delivery"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                  />
                </div>

                <div className="ms-field-block">
                  <label className="ms-checkbox-row" style={{ fontWeight: 700, fontSize: 14.5 }}>
                    <input
                      type="checkbox"
                      checked={hasAdditionalMsg}
                      onChange={(e) => setHasAdditionalMsg(e.target.checked)}
                    />
                    <span>Agregar reglas o mensaje adicional</span>
                  </label>

                  {hasAdditionalMsg && (
                    <textarea
                      className="ms-textarea"
                      placeholder="Ej: Llevar el regalo envuelto con una pista divertida sobre quién eres..."
                      value={additionalMessage}
                      onChange={(e) => setAdditionalMessage(e.target.value)}
                    />
                  )}
                </div>

                <button
                  type="submit"
                  className="ms-btn ms-btn-primary ms-btn-full"
                  disabled={submitting}
                >
                  {submitting ? 'Creando sorteo secreto...' : '¡Crear Sorteo y Generar Enlace!'}
                </button>

                <button
                  type="button"
                  className="ms-btn-link-back"
                  onClick={() => {
                    setError(null);
                    setStep(2);
                  }}
                >
                  ← Regresar a exclusiones
                </button>
              </form>
            )}

            {/* ==================== STEP 4: SHARE & ORGANIZER SUMMARY ==================== */}
            {step === 4 &&
              createdDraw &&
              (() => {
                const joinUrl = buildJoinUrl(createdDraw.code);
                const adminUrl = buildAdminUrl(createdDraw.code, createdDraw.adminToken);
                const shareMessage = `Shhh... es un secreto! Descubre a quién debes hacerle el regalo aquí: ${joinUrl}`;
                const whatsappUrl = buildWhatsAppShareUrl(joinUrl, shareMessage);
                const mailtoUrl = `mailto:?subject=${encodeURIComponent(
                  `${createdDraw.groupName} - Amigo Secreto`
                )}&body=${encodeURIComponent(
                  `¡Hola!\n\n${createdDraw.organizer} te invita a participar en "${createdDraw.groupName}".\n\n${shareMessage}${
                    createdDraw.budget
                      ? `\nPresupuesto: ${createdDraw.currency} ${createdDraw.budget}`
                      : ''
                  }${
                    createdDraw.exchangeDate
                      ? `\nFecha de intercambio: ${formatShortDate(createdDraw.exchangeDate)}`
                      : ''
                  }`
                )}`;

                return (
                  <div>
                    <div className="ms-alert ms-alert-success">
                      <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 1 }} />
                      <div>
                        <strong>¡Sorteo creado con éxito!</strong> Comparte este enlace en tu grupo
                        de WhatsApp o muestra el código QR para que cada participante descubra a
                        quién le regala.
                      </div>
                    </div>

                    <div style={{ marginBottom: 18 }}>
                      <h2 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800 }}>
                        {createdDraw.groupName}
                      </h2>
                      <p className="ms-organizer-line" style={{ marginBottom: 16 }}>
                        <span className="ms-organizer-label">Organizador: </span>
                        <strong>{createdDraw.organizer}</strong> · {createdDraw.participants.length}{' '}
                        participantes
                      </p>

                      <label className="ms-field-label">Enlace grupal del sorteo</label>
                      <div className="ms-share-link-box">
                        <input
                          type="text"
                          className="ms-share-link-input"
                          readOnly
                          value={joinUrl}
                          onFocus={(e) => e.currentTarget.select()}
                        />
                        <button
                          type="button"
                          className="ms-btn ms-btn-light"
                          onClick={() => copyText(joinUrl, 'join-url')}
                        >
                          {copiedId === 'join-url' ? <Check size={15} /> : <Copy size={15} />}
                          <span>{copiedId === 'join-url' ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>

                      <div className="ms-share-actions-grid">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ms-btn ms-btn-green"
                        >
                          <MessageCircle size={18} />
                          <span>Enviar por WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          className="ms-btn ms-btn-primary"
                          onClick={() => copyText(shareMessage, 'full-msg')}
                        >
                          {copiedId === 'full-msg' ? <Check size={18} /> : <Copy size={18} />}
                          <span>
                            {copiedId === 'full-msg' ? '¡Mensaje copiado!' : 'Copiar mensaje'}
                          </span>
                        </button>
                      </div>

                      <div className="ms-share-actions-grid">
                        <Link
                          to={`/es/amigo-secreto-online/${createdDraw.code}/join`}
                          className="ms-btn ms-btn-dark"
                        >
                          <ExternalLink size={17} />
                          <span>Abrir sorteo ahora</span>
                        </Link>

                        <button
                          type="button"
                          className="ms-btn ms-btn-light"
                          onClick={() => setShowQr((v) => !v)}
                        >
                          <QrCode size={17} />
                          <span>{showQr ? 'Ocultar Código QR' : 'Mostrar Código QR'}</span>
                        </button>
                      </div>

                      {showQr && <QrCodeBox url={joinUrl} title={createdDraw.groupName} />}

                      <div style={{ marginTop: 8 }}>
                        <a href={mailtoUrl} className="ms-btn ms-btn-light ms-btn-full">
                          <Mail size={16} />
                          <span>Compartir por Correo Electrónico</span>
                        </a>
                      </div>
                    </div>

                    {/* Individual links */}
                    <div
                      style={{
                        borderTop: '1px solid var(--border-card)',
                        paddingTop: 16,
                        marginBottom: 16,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setShowIndividualLinks((v) => !v)}
                        style={{
                          width: '100%',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 15.5,
                          fontWeight: 700,
                          color: 'var(--text-main)',
                        }}
                      >
                        <span>Enlaces privados individuales por persona (opcional)</span>
                        {showIndividualLinks ? <ChevronUp size={19} /> : <ChevronDown size={19} />}
                      </button>

                      {showIndividualLinks && (
                        <div
                          style={{
                            marginTop: 12,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {createdDraw.participants.map((p) => {
                            const pUrl = buildParticipantUrl(createdDraw.code, p.token);
                            const pMsg = `¡Hola ${p.name}! Shhh... es un secreto! Descubre a quién debes hacerle el regalo en "${createdDraw.groupName}" aquí: ${pUrl}`;
                            return (
                              <div
                                key={p.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 10,
                                  padding: '10px 12px',
                                  borderRadius: 10,
                                  background: 'var(--bg-pill)',
                                  border: '1px solid var(--border-card)',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <span style={{ fontWeight: 700, fontSize: 14.5 }}>{p.name}</span>
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <a
                                    href={buildWhatsAppShareUrl(pUrl, pMsg)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ms-btn ms-btn-green"
                                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                                  >
                                    <MessageCircle size={14} />
                                    <span>WhatsApp</span>
                                  </a>
                                  <button
                                    type="button"
                                    className="ms-btn ms-btn-light"
                                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                                    onClick={() => copyText(pUrl, p.id)}
                                  >
                                    {copiedId === p.id ? <Check size={14} /> : <Copy size={14} />}
                                    <span>{copiedId === p.id ? 'Copiado' : 'Link'}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Organizer Dashboard Box */}
                    <div
                      style={{
                        borderRadius: 14,
                        padding: 16,
                        background: 'var(--bg-pill)',
                        border: '1px solid var(--border-card)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 12,
                      }}
                    >
                      <div>
                        <h3 style={{ margin: '0 0 4px', fontSize: 15.5, fontWeight: 800 }}>
                          Panel del Organizador
                        </h3>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                          Supervisa quiénes ya revelaron, revisa pistas o reinicia el sorteo.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <Link
                          to={`/es/amigo-secreto-online/${createdDraw.code}/admin/${createdDraw.adminToken}`}
                          className="ms-btn ms-btn-outline"
                          style={{ padding: '9px 14px', fontSize: 13.5 }}
                        >
                          <Settings size={15} />
                          <span>Abrir Panel</span>
                        </Link>
                        <button
                          type="button"
                          className="ms-btn ms-btn-light"
                          style={{ padding: '9px 12px', fontSize: 13.5 }}
                          onClick={() => copyText(adminUrl, 'admin-url')}
                        >
                          {copiedId === 'admin-url' ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copiedId === 'admin-url' ? 'Copiado' : 'Link Admin'}</span>
                        </button>
                      </div>
                    </div>

                    <button type="button" className="ms-btn-link-back" onClick={resetWizard}>
                      + Crear otro sorteo nuevo
                    </button>
                  </div>
                );
              })()}
          </div>
        </div>
      </section>

      <LandingInfo onScrollToForm={scrollToForm} />
      <Footer />

      {/* Bulk Paste Modal */}
      {showBulkModal && (
        <div className="ms-modal-backdrop" onClick={() => setShowBulkModal(false)}>
          <div className="ms-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Pegar lista rápida de participantes</h3>
            <p style={{ marginBottom: 12 }}>
              Pega los nombres copiados de WhatsApp o Excel (uno por línea o separados por comas).
              Quitaremos numeraciones y guiones automáticamente:
            </p>
            <textarea
              className="ms-textarea"
              style={{ minHeight: 150, marginTop: 0, marginBottom: 16 }}
              placeholder={'1. Fabián\n2. Elena\n3. Jose\n4. Sofía'}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              autoFocus
            />
            <button
              type="button"
              className="ms-btn ms-btn-primary ms-btn-full"
              onClick={handleApplyBulkList}
            >
              Importar participantes
            </button>
            <button
              type="button"
              className="ms-btn-link-back"
              onClick={() => setShowBulkModal(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
