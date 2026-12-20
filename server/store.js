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

// Cloud persistence via GitHub REST API (Private Repo)
const GITHUB_DB_TOKEN = (process.env.GITHUB_DB_TOKEN || '').trim();
const GITHUB_DB_REPO = (process.env.GITHUB_DB_REPO || '').trim(); // e.g. "xrst15regedit/mazza-sorteos-db"
const GITHUB_DB_PATH = (process.env.GITHUB_DB_PATH || 'draws.json').trim();

let dbCache = { draws: {} };
let remoteSha = null;
let cloudSyncQueue = Promise.resolve();
let cloudReady = false;
let lastCloudSyncAt = null;
let lastCloudError = null;

export function isCloudStorageEnabled() {
  return Boolean(GITHUB_DB_TOKEN && GITHUB_DB_REPO);
}

export function getStorageStatus() {
  return {
    mode: isCloudStorageEnabled() ? 'github-cloud' : 'local-disk',
    cloudReady,
    drawCount: Object.keys(dbCache.draws || {}).length,
    lastCloudSyncAt,
    hasCloudError: Boolean(lastCloudError),
  };
}

function ensureLocalStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ draws: {} }, null, 2), 'utf8');
  }
}

function readLocalDb() {
  ensureLocalStorage();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.draws ? parsed : { draws: {} };
  } catch {
    return { draws: {} };
  }
}

function writeLocalDb(db) {
  ensureLocalStorage();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function githubHeaders() {
  return {
    Authorization: `Bearer ${GITHUB_DB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'MazzaSorteos-CloudStore/2.1',
  };
}

function githubContentsUrl() {
  return `https://api.github.com/repos/${GITHUB_DB_REPO}/contents/${GITHUB_DB_PATH}`;
}

async function fetchFromGitHub() {
  const res = await fetch(githubContentsUrl(), {
    method: 'GET',
    headers: githubHeaders(),
  });

  if (res.status === 404) {
    return { exists: false, sha: null, db: { draws: {} } };
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub GET falló (${res.status}): ${body.slice(0, 180)}`);
  }

  const payload = await res.json();
  const rawJson = Buffer.from(payload.content || '', 'base64').toString('utf8');
  const parsed = JSON.parse(rawJson);
  const db = parsed && typeof parsed === 'object' && parsed.draws ? parsed : { draws: {} };
  return { exists: true, sha: payload.sha, db };
}

async function pushToGitHubNow(snapshotJson) {
  if (!isCloudStorageEnabled()) return;

  const contentBase64 = Buffer.from(snapshotJson, 'utf8').toString('base64');

  for (let attempt = 1; attempt <= 3; attempt++) {
    const body = {
      message: `sync: update draws (${new Date().toISOString()})`,
      content: contentBase64,
    };
    if (remoteSha) {
      body.sha = remoteSha;
    }

    const res = await fetch(githubContentsUrl(), {
      method: 'PUT',
      headers: githubHeaders(),
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = await res.json();
      remoteSha = data?.content?.sha || remoteSha;
      cloudReady = true;
      lastCloudSyncAt = new Date().toISOString();
      lastCloudError = null;
      return;
    }

    // Handle SHA conflict (409 or 422) by refreshing remote SHA and merging draws
    if ((res.status === 409 || res.status === 422) && attempt < 3) {
      const latest = await fetchFromGitHub();
      remoteSha = latest.sha;
      // Merge remote draws that don't exist locally yet so nothing is lost
      if (latest.db?.draws) {
        for (const [k, v] of Object.entries(latest.db.draws)) {
          if (!dbCache.draws[k] && !deletedCodes.has(k)) {
            dbCache.draws[k] = v;
          }
        }
      }
      continue;
    }

    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub PUT falló (${res.status}): ${errText.slice(0, 180)}`);
  }
}

const deletedCodes = new Set();

function persistChanges() {
  writeLocalDb(dbCache);
  if (!isCloudStorageEnabled()) {
    return Promise.resolve();
  }

  const snapshot = JSON.stringify(dbCache, null, 2);
  cloudSyncQueue = cloudSyncQueue
    .then(() => pushToGitHubNow(snapshot))
    .catch((err) => {
      lastCloudError = err?.message || String(err);
      console.error('[CloudStore] Error sincronizando con GitHub:', lastCloudError);
    });

  return cloudSyncQueue;
}

/**
 * Loads all draws from permanent Cloud Storage (if configured) or local disk on startup.
 */
export async function initStore() {
  const localDb = readLocalDb();

  if (!isCloudStorageEnabled()) {
    dbCache = localDb;
    console.log(
      `[Store] Modo disco local (${Object.keys(dbCache.draws).length} sorteos cargados).`
    );
    return;
  }

  try {
    const remote = await fetchFromGitHub();
    if (remote.exists) {
      remoteSha = remote.sha;
      dbCache = {
        draws: {
          ...(localDb.draws || {}),
          ...(remote.db.draws || {}),
        },
      };
      writeLocalDb(dbCache);
      cloudReady = true;
      lastCloudSyncAt = new Date().toISOString();
      console.log(
        `[CloudStore] Conectado a ${GITHUB_DB_REPO} (${
          Object.keys(dbCache.draws).length
        } sorteos permanentes restaurados).`
      );
    } else {
      dbCache = localDb;
      await pushToGitHubNow(JSON.stringify(dbCache, null, 2));
      console.log(`[CloudStore] Inicializado archivo ${GITHUB_DB_PATH} en ${GITHUB_DB_REPO}.`);
    }
  } catch (err) {
    lastCloudError = err?.message || String(err);
    console.error('[CloudStore] Falló carga inicial, usando respaldo local:', lastCloudError);
    dbCache = localDb;
  }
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

  let code = generateCode(12);
  while (dbCache.draws[code]) {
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

  deletedCodes.delete(code);
  dbCache.draws[code] = draw;
  await persistChanges();
  return draw;
}

export function getPublicDraw(code) {
  const draw = dbCache.draws[code];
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
  const draw = dbCache.draws[code];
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
  const draw = dbCache.draws[code];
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
  await persistChanges();

  return {
    status: 200,
    data: buildRevealPayload(draw, participant),
  };
}

export function getSavedReceipt(code, { participantId, receiptToken }) {
  const draw = dbCache.draws[code];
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

export async function updateParticipantWishlist(code, { participantId, receiptToken, wishlist }) {
  const draw = dbCache.draws[code];
  if (!draw) {
    return { status: 404, error: 'Sorteo no encontrado.' };
  }
  const participant = draw.participants.find((p) => p.id === participantId);
  if (!participant || !receiptToken || participant.receiptToken !== receiptToken) {
    return { status: 403, error: 'No autorizado para editar esta lista de deseos.' };
  }

  participant.wishlist = String(wishlist || '').trim().slice(0, 300);
  await persistChanges();
  return {
    status: 200,
    data: {
      participantId: participant.id,
      myWishlist: participant.wishlist,
    },
  };
}

export function getAdminDraw(code, adminToken) {
  const draw = dbCache.draws[code];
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
  const draw = dbCache.draws[code];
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
  await persistChanges();
  return { status: 200, data: getAdminDraw(code, adminToken) };
}

export async function reshuffleDraw(code, adminToken) {
  const draw = dbCache.draws[code];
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

  await persistChanges();
  return { status: 200, data: getAdminDraw(code, adminToken) };
}

export async function deleteDraw(code, adminToken) {
  const draw = dbCache.draws[code];
  if (!draw || draw.adminToken !== adminToken) {
    return { status: 403, error: 'No autorizado para eliminar este sorteo.' };
  }
  deletedCodes.add(code);
  delete dbCache.draws[code];
  await persistChanges();
  return { status: 200, ok: true };
}
