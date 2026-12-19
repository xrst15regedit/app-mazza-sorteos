import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateCode, generateToken, solveSecretSanta } from './solver.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'draws.json');

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ draws: {} }, null, 2), 'utf8');
  }
}

function readDb() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.draws ? parsed : { draws: {} };
  } catch {
    return { draws: {} };
  }
}

function writeDb(db) {
  ensureStorage();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function createDraw({
  participants,
  exclusions = {},
  organizer,
  groupName,
  exchangeDate,
  budget,
  currency = 'S/',
  location = '',
  additionalMessage = '',
}) {
  const cleanNames = participants.map((n) => String(n || '').trim()).filter(Boolean);
  if (cleanNames.length < 3) {
    throw new Error('Debes agregar al menos 3 participantes para realizar el sorteo.');
  }

  const seenLower = new Set();
  for (const name of cleanNames) {
    const lower = name.toLowerCase();
    if (seenLower.has(lower)) {
      throw new Error(
        `El nombre "${name}" está repetido. Cada participante debe tener un nombre único.`
      );
    }
    seenLower.add(lower);
  }

  const participantObjs = cleanNames.map((name, idx) => ({
    id: `p_${idx + 1}_${generateCode(6)}`,
    token: generateToken('p'),
    receiptToken: generateToken('rcpt'),
    name,
    wishlist: '',
    exclusions: [],
    assignedToId: null,
    assignedToName: null,
    revealed: false,
    revealedAt: null,
  }));

  const nameToId = new Map(participantObjs.map((p) => [p.name, p.id]));
  const exclusionsById = {};

  for (const p of participantObjs) {
    const excludedNames = Array.isArray(exclusions[p.name]) ? exclusions[p.name] : [];
    const excludedIds = excludedNames
      .map((exName) => nameToId.get(exName))
      .filter((id) => id && id !== p.id);
    p.exclusions = excludedIds;
    exclusionsById[p.id] = excludedIds;
  }

  const assignment = solveSecretSanta(
    participantObjs.map((p) => p.id),
    exclusionsById
  );

  if (!assignment) {
    throw new Error(
      'No es posible realizar el sorteo con las exclusiones seleccionadas. Reduce algunas exclusiones e inténtalo nuevamente.'
    );
  }

  const idToName = new Map(participantObjs.map((p) => [p.id, p.name]));
  for (const p of participantObjs) {
    const assignedId = assignment[p.id];
    p.assignedToId = assignedId;
    p.assignedToName = idToName.get(assignedId);
  }

  const db = readDb();
  let code = generateCode(12);
  while (db.draws[code]) {
    code = generateCode(12);
  }

  const draw = {
    code,
    adminToken: generateToken('adm'),
    organizer: String(organizer || '').trim() || 'Organizador',
    groupName: String(groupName || '').trim() || `Amigo Secreto ${new Date().getFullYear()}`,
    exchangeDate: String(exchangeDate || '').trim(),
    budget: String(budget ?? '').trim(),
    currency: String(currency || 'S/').trim() || 'S/',
    location: String(location || '').trim(),
    additionalMessage: String(additionalMessage || '').trim(),
    createdAt: new Date().toISOString(),
    participants: participantObjs,
  };

  db.draws[code] = draw;
  writeDb(db);
  return draw;
}

export function getPublicDraw(code) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw) return null;

  return {
    code: draw.code,
    organizer: draw.organizer,
    groupName: draw.groupName,
    exchangeDate: draw.exchangeDate,
    budget: draw.budget,
    currency: draw.currency,
    location: draw.location || '',
    additionalMessage: draw.additionalMessage,
    createdAt: draw.createdAt,
    participants: draw.participants.map((p) => ({
      id: p.id,
      name: p.name,
      hasWishlist: Boolean(p.wishlist && p.wishlist.trim()),
      revealed: p.revealed,
      revealedAt: p.revealedAt,
    })),
  };
}

export function getParticipantByToken(code, participantToken) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw) return null;

  const participant = draw.participants.find((p) => p.token === participantToken);
  if (!participant) return null;

  return {
    code: draw.code,
    organizer: draw.organizer,
    groupName: draw.groupName,
    exchangeDate: draw.exchangeDate,
    budget: draw.budget,
    currency: draw.currency,
    location: draw.location || '',
    additionalMessage: draw.additionalMessage,
    participant: {
      id: participant.id,
      name: participant.name,
      hasWishlist: Boolean(participant.wishlist && participant.wishlist.trim()),
      revealed: participant.revealed,
      revealedAt: participant.revealedAt,
    },
    allNames: draw.participants.map((p) => p.name),
  };
}

function buildRevealPayload(draw, participant) {
  const assignedReceiver = draw.participants.find((p) => p.id === participant.assignedToId);
  return {
    participantId: participant.id,
    participantName: participant.name,
    assignedToName: participant.assignedToName,
    assignedToWishlist: assignedReceiver?.wishlist || '',
    myWishlist: participant.wishlist || '',
    receiptToken: participant.receiptToken,
    revealedAt: participant.revealedAt,
    allNames: draw.participants.map((p) => p.name),
    event: {
      code: draw.code,
      organizer: draw.organizer,
      groupName: draw.groupName,
      exchangeDate: draw.exchangeDate,
      budget: draw.budget,
      currency: draw.currency,
      location: draw.location || '',
      additionalMessage: draw.additionalMessage,
    },
  };
}

export function revealParticipant(code, { participantId, participantToken }) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw) {
    return { status: 404, error: 'No encontramos este sorteo. Verifica el enlace.' };
  }

  const participant = participantToken
    ? draw.participants.find((p) => p.token === participantToken)
    : draw.participants.find((p) => p.id === participantId);

  if (!participant) {
    return { status: 404, error: 'Participante no encontrado en este sorteo.' };
  }

  if (participant.revealed) {
    return {
      status: 409,
      error: 'Este enlace ya fue utilizado. El participante ya reveló su Amigo Secreto.',
      alreadyRevealed: true,
    };
  }

  if (!participant.receiptToken) {
    participant.receiptToken = generateToken('rcpt');
  }
  participant.revealed = true;
  participant.revealedAt = new Date().toISOString();
  writeDb(db);

  return {
    status: 200,
    data: buildRevealPayload(draw, participant),
  };
}

export function getSavedReceipt(code, { participantId, receiptToken }) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw) {
    return { status: 404, error: 'Sorteo no encontrado.' };
  }
  const participant = draw.participants.find((p) => p.id === participantId);
  if (
    !participant ||
    !participant.revealed ||
    !receiptToken ||
    participant.receiptToken !== receiptToken
  ) {
    return { status: 403, error: 'Recibo no válido o expirado.' };
  }
  return {
    status: 200,
    data: buildRevealPayload(draw, participant),
  };
}

export function updateParticipantWishlist(code, { participantId, receiptToken, wishlist }) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw) {
    return { status: 404, error: 'Sorteo no encontrado.' };
  }
  const participant = draw.participants.find((p) => p.id === participantId);
  if (!participant || !receiptToken || participant.receiptToken !== receiptToken) {
    return { status: 403, error: 'No autorizado para editar esta lista de deseos.' };
  }

  participant.wishlist = String(wishlist || '').trim().slice(0, 300);
  writeDb(db);
  return {
    status: 200,
    data: {
      participantId: participant.id,
      myWishlist: participant.wishlist,
    },
  };
}

export function getAdminDraw(code, adminToken) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw || draw.adminToken !== adminToken) return null;

  const idToName = new Map(draw.participants.map((p) => [p.id, p.name]));
  return {
    code: draw.code,
    adminToken: draw.adminToken,
    organizer: draw.organizer,
    groupName: draw.groupName,
    exchangeDate: draw.exchangeDate,
    budget: draw.budget,
    currency: draw.currency,
    location: draw.location || '',
    additionalMessage: draw.additionalMessage,
    createdAt: draw.createdAt,
    participants: draw.participants.map((p) => ({
      id: p.id,
      token: p.token,
      name: p.name,
      wishlist: p.wishlist || '',
      exclusions: p.exclusions.map((eid) => idToName.get(eid)).filter(Boolean),
      revealed: p.revealed,
      revealedAt: p.revealedAt,
    })),
  };
}

export function unlockParticipant(code, adminToken, participantId) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw || draw.adminToken !== adminToken) {
    return { status: 403, error: 'No autorizado para administrar este sorteo.' };
  }

  const participant = draw.participants.find((p) => p.id === participantId);
  if (!participant) {
    return { status: 404, error: 'Participante no encontrado.' };
  }

  participant.revealed = false;
  participant.revealedAt = null;
  participant.receiptToken = generateToken('rcpt');
  writeDb(db);
  return { status: 200, data: getAdminDraw(code, adminToken) };
}

export function reshuffleDraw(code, adminToken) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw || draw.adminToken !== adminToken) {
    return { status: 403, error: 'No autorizado para administrar este sorteo.' };
  }

  const exclusionsById = {};
  for (const p of draw.participants) {
    exclusionsById[p.id] = p.exclusions || [];
  }

  const assignment = solveSecretSanta(
    draw.participants.map((p) => p.id),
    exclusionsById
  );
  if (!assignment) {
    return { status: 400, error: 'No se pudo generar un nuevo sorteo con las exclusiones actuales.' };
  }

  const idToName = new Map(draw.participants.map((p) => [p.id, p.name]));
  for (const p of draw.participants) {
    p.assignedToId = assignment[p.id];
    p.assignedToName = idToName.get(p.assignedToId);
    p.revealed = false;
    p.revealedAt = null;
    p.receiptToken = generateToken('rcpt');
  }

  writeDb(db);
  return { status: 200, data: getAdminDraw(code, adminToken) };
}

export function deleteDraw(code, adminToken) {
  const db = readDb();
  const draw = db.draws[code];
  if (!draw || draw.adminToken !== adminToken) {
    return { status: 403, error: 'No autorizado para eliminar este sorteo.' };
  }
  delete db.draws[code];
  writeDb(db);
  return { status: 200, ok: true };
}
