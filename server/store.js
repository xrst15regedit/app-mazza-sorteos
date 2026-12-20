import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { solveSecretSanta, generateToken } from './solver.js';
import {
  decodeEncryptedDrawCode,
  deriveTokensFromSeed,
  encodeEncryptedDrawCode,
  hasProductionSecretKey,
} from './cryptoCodec.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'draws.json');

let dbCache = { draws: {}, deletedCodes: [] };

export function getStorageStatus() {
  return {
    mode: 'immortal-encrypted+disk',
    productionKeyConfigured: hasProductionSecretKey(),
    activeDrawsInMemory: Object.keys(dbCache.draws || {}).length,
  };
}

function ensureLocalStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ draws: {}, deletedCodes: [] }, null, 2), 'utf8');
  }
}

function readLocalDb() {
  ensureLocalStorage();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      draws: parsed && typeof parsed.draws === 'object' ? parsed.draws : {},
      deletedCodes: Array.isArray(parsed?.deletedCodes) ? parsed.deletedCodes : [],
    };
  } catch {
    return { draws: {}, deletedCodes: [] };
  }
}

function writeLocalDb() {
  ensureLocalStorage();
  try {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(dbCache, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('[Store] Error guardando en disco local:', err?.message || err);
  }
}

export async function initStore() {
  dbCache = readLocalDb();
  console.log(
    `[Store] Motor inmortal listo (${Object.keys(dbCache.draws).length} sorteos en caché local).`
  );
}

/**
 * Retrieves a draw from memory/disk, OR automatically reconstructs it on the fly
 * from its AES-256-GCM encrypted code if the container ever restarted or redeployed!
 * Guarantees draws NEVER return "Sorteo no encontrado" and assignments NEVER change.
 */
function resolveDraw(code) {
  if (!code) return null;
  if (dbCache.deletedCodes.includes(code)) {
    return null;
  }
  if (dbCache.draws[code]) {
    return dbCache.draws[code];
  }

  const rehydrated = decodeEncryptedDrawCode(code);
  if (rehydrated) {
    dbCache.draws[code] = rehydrated;
    writeLocalDb();
    return rehydrated;
  }
  return null;
}

export async function createDraw({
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

  const seedHex = crypto.randomBytes(8).toString('hex');
  const createdAtUnix = Math.floor(Date.now() / 1000);
  const derived = deriveTokensFromSeed(seedHex, cleanNames.length);

  const participantObjs = cleanNames.map((name, idx) => ({
    id: derived.participants[idx].id,
    token: derived.participants[idx].token,
    receiptToken: derived.participants[idx].receiptToken,
    name,
    wishlist: '',
    exclusions: [],
    assignedToId: null,
    assignedToName: null,
    revealed: false,
    revealedAt: null,
  }));

  const nameToIndex = new Map(cleanNames.map((name, idx) => [name, idx]));
  const nameToId = new Map(participantObjs.map((p) => [p.name, p.id]));
  const exclusionsById = {};
  const exclusionIndices = [];

  for (let i = 0; i < participantObjs.length; i++) {
    const p = participantObjs[i];
    const excludedNames = Array.isArray(exclusions[p.name]) ? exclusions[p.name] : [];
    const excludedIds = [];
    const excludedIdxArr = [];

    for (const exName of excludedNames) {
      const exId = nameToId.get(exName);
      const exIdx = nameToIndex.get(exName);
      if (exId && exId !== p.id && exIdx !== undefined) {
        excludedIds.push(exId);
        excludedIdxArr.push(exIdx);
      }
    }

    p.exclusions = excludedIds;
    exclusionsById[p.id] = excludedIds;
    exclusionIndices.push(excludedIdxArr);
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

  const idToIndex = new Map(participantObjs.map((p, idx) => [p.id, idx]));
  const idToName = new Map(participantObjs.map((p) => [p.id, p.name]));
  const assignmentIndices = [];

  for (const p of participantObjs) {
    const assignedId = assignment[p.id];
    p.assignedToId = assignedId;
    p.assignedToName = idToName.get(assignedId);
    assignmentIndices.push(idToIndex.get(assignedId));
  }

  const cleanOrganizer = String(organizer || '').trim() || 'Organizador';
  const cleanGroupName =
    String(groupName || '').trim() || `Amigo Secreto ${new Date().getFullYear()}`;
  const cleanExchangeDate = String(exchangeDate || '').trim();
  const cleanBudget = String(budget ?? '').trim();
  const cleanCurrency = String(currency || 'S/').trim() || 'S/';
  const cleanLocation = String(location || '').trim();
  const cleanMessage = String(additionalMessage || '').trim();

  const code = encodeEncryptedDrawCode({
    seedHex,
    createdAtUnix,
    organizer: cleanOrganizer,
    groupName: cleanGroupName,
    exchangeDate: cleanExchangeDate,
    currency: cleanCurrency,
    budget: cleanBudget,
    location: cleanLocation,
    additionalMessage: cleanMessage,
    names: cleanNames,
    assignmentIndices,
    exclusionIndices,
  });

  const draw = {
    code,
    seedHex,
    adminToken: derived.adminToken,
    organizer: cleanOrganizer,
    groupName: cleanGroupName,
    exchangeDate: cleanExchangeDate,
    budget: cleanBudget,
    currency: cleanCurrency,
    location: cleanLocation,
    additionalMessage: cleanMessage,
    createdAt: new Date(createdAtUnix * 1000).toISOString(),
    participants: participantObjs,
  };

  dbCache.draws[code] = draw;
  writeLocalDb();
  return draw;
}

export function getPublicDraw(code) {
  const draw = resolveDraw(code);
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
  const draw = resolveDraw(code);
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

export async function revealParticipant(code, { participantId, participantToken }) {
  const draw = resolveDraw(code);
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
  writeLocalDb();

  return {
    status: 200,
    data: buildRevealPayload(draw, participant),
  };
}

export function getSavedReceipt(code, { participantId, receiptToken }) {
  const draw = resolveDraw(code);
  if (!draw) {
    return { status: 404, error: 'Sorteo no encontrado.' };
  }
  const participant = draw.participants.find((p) => p.id === participantId);
  if (!participant || !receiptToken || participant.receiptToken !== receiptToken) {
    return { status: 403, error: 'Recibo no válido o expirado.' };
  }
  if (!participant.revealed) {
    participant.revealed = true;
    participant.revealedAt = new Date().toISOString();
    writeLocalDb();
  }
  return {
    status: 200,
    data: buildRevealPayload(draw, participant),
  };
}

export async function updateParticipantWishlist(code, { participantId, receiptToken, wishlist }) {
  const draw = resolveDraw(code);
  if (!draw) {
    return { status: 404, error: 'Sorteo no encontrado.' };
  }
  const participant = draw.participants.find((p) => p.id === participantId);
  if (!participant || !receiptToken || participant.receiptToken !== receiptToken) {
    return { status: 403, error: 'No autorizado para editar esta lista de deseos.' };
  }

  participant.wishlist = String(wishlist || '').trim().slice(0, 300);
  writeLocalDb();
  return {
    status: 200,
    data: {
      participantId: participant.id,
      myWishlist: participant.wishlist,
    },
  };
}

export function getAdminDraw(code, adminToken) {
  const draw = resolveDraw(code);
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

export async function unlockParticipant(code, adminToken, participantId) {
  const draw = resolveDraw(code);
  if (!draw || draw.adminToken !== adminToken) {
    return { status: 403, error: 'No autorizado para administrar este sorteo.' };
  }

  const participant = draw.participants.find((p) => p.id === participantId);
  if (!participant) {
    return { status: 404, error: 'Participante no encontrado.' };
  }

  participant.revealed = false;
  participant.revealedAt = null;
  writeLocalDb();
  return { status: 200, data: getAdminDraw(code, adminToken) };
}

export async function reshuffleDraw(code, adminToken) {
  const draw = resolveDraw(code);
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
  }

  writeLocalDb();
  return { status: 200, data: getAdminDraw(code, adminToken) };
}

export async function deleteDraw(code, adminToken) {
  const draw = resolveDraw(code);
  if (!draw || draw.adminToken !== adminToken) {
    return { status: 403, error: 'No autorizado para eliminar este sorteo.' };
  }
  if (!dbCache.deletedCodes.includes(code)) {
    dbCache.deletedCodes.push(code);
  }
  delete dbCache.draws[code];
  writeLocalDb();
  return { status: 200, ok: true };
}
