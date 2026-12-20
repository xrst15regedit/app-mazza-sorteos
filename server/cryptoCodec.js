import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, '..', 'data');
const LOCAL_KEY_FILE = path.join(DATA_DIR, '.draw_secret');

let cachedMasterKey = null;

/**
 * Returns a deterministic 32-byte AES-256 key derived from DRAW_SECRET_KEY
 * (configured in Render Environment Variables) or a persisted local dev secret.
 */
export function getMasterKey() {
  if (cachedMasterKey) return cachedMasterKey;

  const envSecret = (process.env.DRAW_SECRET_KEY || '').trim();
  if (envSecret) {
    cachedMasterKey = crypto.createHash('sha256').update(envSecret, 'utf8').digest();
    return cachedMasterKey;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  let localSecret = '';
  if (fs.existsSync(LOCAL_KEY_FILE)) {
    localSecret = fs.readFileSync(LOCAL_KEY_FILE, 'utf8').trim();
  }
  if (!localSecret) {
    localSecret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(LOCAL_KEY_FILE, localSecret, 'utf8');
  }
  cachedMasterKey = crypto.createHash('sha256').update(localSecret, 'utf8').digest();
  return cachedMasterKey;
}

export function hasProductionSecretKey() {
  return Boolean((process.env.DRAW_SECRET_KEY || '').trim());
}

/**
 * Deterministically derives tokens from the draw's secret seed so that
 * rehydrating a draw after any server restart yields identical admin & participant URLs.
 */
export function deriveTokensFromSeed(seedHex, participantCount) {
  const key = getMasterKey();
  const hmacHex = (label, len) =>
    crypto.createHmac('sha256', key).update(`${seedHex}:${label}`).digest('hex').slice(0, len);

  const adminToken = `adm_${hmacHex('admin', 24)}`;
  const participants = [];
  for (let i = 0; i < participantCount; i++) {
    participants.push({
      id: `p_${i + 1}_${hmacHex(`id:${i}`, 6)}`,
      token: `p_${hmacHex(`tok:${i}`, 20)}`,
      receiptToken: `rcpt_${hmacHex(`rcpt:${i}`, 20)}`,
    });
  }
  return { adminToken, participants };
}

/**
 * Encodes and encrypts the complete immutable draw definition into a compact,
 * URL-safe AES-256-GCM self-healing code (`ms_...`).
 * Nobody without DRAW_SECRET_KEY can decrypt or tamper with the assignments.
 */
export function encodeEncryptedDrawCode(payload) {
  const key = getMasterKey();
  // Compact tuple representation to minimize URL & QR size
  const tuple = [
    1, // schema version
    payload.seedHex,
    payload.createdAtUnix,
    payload.organizer,
    payload.groupName,
    payload.exchangeDate || '',
    payload.currency || 'S/',
    payload.budget || '',
    payload.location || '',
    payload.additionalMessage || '',
    payload.names, // string[]
    payload.assignmentIndices, // number[] (giverIdx -> receiverIdx)
    payload.exclusionIndices, // number[][] (giverIdx -> excludedReceiverIndices)
  ];

  const rawBuffer = Buffer.from(JSON.stringify(tuple), 'utf8');
  const compressed = zlib.deflateRawSync(rawBuffer, { level: 9 });

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: 12 });
  const encrypted = Buffer.concat([cipher.update(compressed), cipher.final()]);
  const tag = cipher.getAuthTag();

  const combined = Buffer.concat([iv, tag, encrypted]);
  return `ms_${combined.toString('base64url')}`;
}

/**
 * Decrypts and reconstructs a full draw object from an `ms_...` code.
 * Returns null if the code is not an `ms_` token or fails GCM authentication.
 */
export function decodeEncryptedDrawCode(code) {
  if (typeof code !== 'string' || !code.startsWith('ms_')) {
    return null;
  }

  try {
    const key = getMasterKey();
    const combined = Buffer.from(code.slice(3), 'base64url');
    if (combined.length < 26) return null;

    const iv = combined.subarray(0, 12);
    const tag = combined.subarray(12, 24);
    const ciphertext = combined.subarray(24);

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 12 });
    decipher.setAuthTag(tag);
    const compressed = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    const jsonStr = zlib.inflateRawSync(compressed).toString('utf8');
    const tuple = JSON.parse(jsonStr);

    if (!Array.isArray(tuple) || tuple[0] !== 1) return null;

    const [
      ,
      seedHex,
      createdAtUnix,
      organizer,
      groupName,
      exchangeDate,
      currency,
      budget,
      location,
      additionalMessage,
      names,
      assignmentIndices,
      exclusionIndices,
    ] = tuple;

    if (!Array.isArray(names) || names.length < 3) return null;
    if (!Array.isArray(assignmentIndices) || assignmentIndices.length !== names.length) return null;

    const derived = deriveTokensFromSeed(seedHex, names.length);

    const participantObjs = names.map((name, idx) => ({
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

    for (let i = 0; i < participantObjs.length; i++) {
      const receiverIdx = assignmentIndices[i];
      const receiver = participantObjs[receiverIdx];
      participantObjs[i].assignedToId = receiver.id;
      participantObjs[i].assignedToName = receiver.name;

      const exIdxList = Array.isArray(exclusionIndices?.[i]) ? exclusionIndices[i] : [];
      participantObjs[i].exclusions = exIdxList
        .map((rIdx) => participantObjs[rIdx]?.id)
        .filter(Boolean);
    }

    return {
      code,
      seedHex,
      adminToken: derived.adminToken,
      organizer,
      groupName,
      exchangeDate,
      budget,
      currency,
      location,
      additionalMessage,
      createdAt: new Date((createdAtUnix || Math.floor(Date.now() / 1000)) * 1000).toISOString(),
      participants: participantObjs,
    };
  } catch {
    return null;
  }
}
