import crypto from 'crypto';

/**
 * Cryptographically secure Fisher-Yates shuffle.
 */
function secureShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Solves a Secret Santa derangement respecting arbitrary exclusions.
 * Uses Minimum Remaining Values (MRV) ordering + randomized backtracking
 * so every valid solution can be found rapidly and fairly.
 *
 * @param {string[]} participantIds - Array of unique participant IDs (length >= 3)
 * @param {Record<string, string[]>} exclusionsMap - Map of giverId -> array of forbidden receiverIds
 * @returns {Record<string, string> | null} Map of giverId -> receiverId, or null if impossible
 */
export function solveSecretSanta(participantIds, exclusionsMap = {}) {
  const n = participantIds.length;
  if (n < 3) return null;

  const allowed = new Map();
  for (const giver of participantIds) {
    const excluded = new Set(exclusionsMap[giver] || []);
    excluded.add(giver); // Cannot draw oneself
    const candidates = participantIds.filter((candidate) => !excluded.has(candidate));
    if (candidates.length === 0) return null;
    allowed.set(giver, secureShuffle(candidates));
  }

  // Quick check: every participant must also be receivable by at least one other person
  for (const receiver of participantIds) {
    const canBeReceived = participantIds.some(
      (giver) => giver !== receiver && !(exclusionsMap[giver] || []).includes(receiver)
    );
    if (!canBeReceived) return null;
  }

  const assignment = {};
  const usedReceivers = new Set();
  const unassigned = new Set(participantIds);
  let steps = 0;
  const MAX_STEPS = 200000;

  function backtrack() {
    if (unassigned.size === 0) return true;
    if (++steps > MAX_STEPS) return false;

    // Pick unassigned giver with fewest currently available receivers (MRV heuristic)
    let chosenGiver = null;
    let bestCandidates = null;

    for (const giver of unassigned) {
      const candidates = allowed.get(giver).filter((r) => !usedReceivers.has(r));
      if (candidates.length === 0) return false;
      if (bestCandidates === null || candidates.length < bestCandidates.length) {
        chosenGiver = giver;
        bestCandidates = candidates;
        if (candidates.length === 1) break;
      }
    }

    unassigned.delete(chosenGiver);
    for (const receiver of bestCandidates) {
      assignment[chosenGiver] = receiver;
      usedReceivers.add(receiver);
      if (backtrack()) return true;
      usedReceivers.delete(receiver);
      delete assignment[chosenGiver];
    }
    unassigned.add(chosenGiver);
    return false;
  }

  return backtrack() ? assignment : null;
}

/**
 * Generates a URL-safe alphanumeric code matching the style of App-Sorteos (e.g. 12 chars).
 */
export function generateCode(length = 12) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return result;
}

export function generateToken(prefix = 'tok') {
  return `${prefix}_${crypto.randomBytes(12).toString('hex')}`;
}
