export interface PublicParticipant {
  id: string;
  name: string;
  hasWishlist?: boolean;
  revealed: boolean;
  revealedAt: string | null;
}

export interface PublicDraw {
  code: string;
  organizer: string;
  groupName: string;
  exchangeDate: string;
  budget: string;
  currency: string;
  location: string;
  additionalMessage: string;
  createdAt: string;
  participants: PublicParticipant[];
}

export interface AdminParticipant extends PublicParticipant {
  token: string;
  wishlist: string;
  exclusions: string[];
}

export interface AdminDraw {
  code: string;
  adminToken: string;
  organizer: string;
  groupName: string;
  exchangeDate: string;
  budget: string;
  currency: string;
  location: string;
  additionalMessage: string;
  createdAt: string;
  participants: AdminParticipant[];
}

export interface RevealResult {
  participantId: string;
  participantName: string;
  assignedToName: string;
  assignedToWishlist: string;
  myWishlist: string;
  receiptToken: string;
  revealedAt: string;
  allNames: string[];
  event: {
    code: string;
    organizer: string;
    groupName: string;
    exchangeDate: string;
    budget: string;
    currency: string;
    location: string;
    additionalMessage: string;
  };
}

export interface SavedDrawEntry {
  code: string;
  adminToken: string;
  groupName: string;
  organizer: string;
  participantCount: number;
  createdAt: string;
}

export interface LocalReceipt {
  code: string;
  participantId: string;
  participantName: string;
  receiptToken: string;
}

const SAVED_DRAWS_KEY = 'mazzasorteos_saved_draws';
const RECEIPTS_KEY = 'mazzasorteos_receipts';
const THEME_KEY = 'mazzasorteos_theme';

export type ThemeMode = 'dark' | 'light';

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export function applyTheme(theme: ThemeMode) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function getSavedDraws(): SavedDrawEntry[] {
  try {
    const raw = localStorage.getItem(SAVED_DRAWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDrawLocally(draw: AdminDraw) {
  const existing = getSavedDraws().filter((d) => d.code !== draw.code);
  existing.unshift({
    code: draw.code,
    adminToken: draw.adminToken,
    groupName: draw.groupName,
    organizer: draw.organizer,
    participantCount: draw.participants.length,
    createdAt: draw.createdAt,
  });
  localStorage.setItem(SAVED_DRAWS_KEY, JSON.stringify(existing.slice(0, 30)));
}

export function removeSavedDrawLocally(code: string) {
  const filtered = getSavedDraws().filter((d) => d.code !== code);
  localStorage.setItem(SAVED_DRAWS_KEY, JSON.stringify(filtered));
}

export function saveLocalReceipt(receipt: LocalReceipt) {
  try {
    const raw = localStorage.getItem(RECEIPTS_KEY);
    const list: LocalReceipt[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter(
      (r) => !(r.code === receipt.code && r.participantId === receipt.participantId)
    );
    filtered.unshift(receipt);
    localStorage.setItem(RECEIPTS_KEY, JSON.stringify(filtered.slice(0, 40)));
  } catch {
    // ignore
  }
}

export function getLocalReceiptsForDraw(code: string): LocalReceipt[] {
  try {
    const raw = localStorage.getItem(RECEIPTS_KEY);
    if (!raw) return [];
    const list: LocalReceipt[] = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((r) => r.code === code) : [];
  } catch {
    return [];
  }
}

export function buildJoinUrl(code: string): string {
  return `${window.location.origin}/es/amigo-secreto-online/${code}/join`;
}

export function buildParticipantUrl(code: string, participantToken: string): string {
  return `${window.location.origin}/es/amigo-secreto-online/${code}/p/${participantToken}`;
}

export function buildAdminUrl(code: string, adminToken: string): string {
  return `${window.location.origin}/es/amigo-secreto-online/${code}/admin/${adminToken}`;
}

export function buildWhatsAppShareUrl(joinUrl: string, customPrefix?: string): string {
  const text =
    customPrefix ||
    `Shhh... es un secreto! Descubre a quién debes hacerle el regalo aquí: ${joinUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [yyyy, mm, dd] = parts;
  return `${dd}/${mm}/${yyyy.slice(-2)}`;
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Ocurrió un error al comunicarse con el servidor.');
  }
  return data as T;
}

export async function apiValidateExclusions(
  participants: string[],
  exclusions: Record<string, string[]>
): Promise<{ valid: boolean; message?: string }> {
  const res = await fetch('/api/draws/validate-exclusions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ participants, exclusions }),
  });
  return handleJson(res);
}

export async function apiCreateDraw(payload: {
  participants: string[];
  exclusions: Record<string, string[]>;
  organizer: string;
  groupName: string;
  exchangeDate: string;
  budget: string;
  currency: string;
  location: string;
  additionalMessage: string;
}): Promise<AdminDraw> {
  const res = await fetch('/api/draws', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<AdminDraw>(res);
}

export async function apiGetPublicDraw(code: string): Promise<PublicDraw> {
  const res = await fetch(`/api/draws/${encodeURIComponent(code)}`);
  return handleJson<PublicDraw>(res);
}

export async function apiGetParticipantInvite(
  code: string,
  token: string
): Promise<{
  code: string;
  organizer: string;
  groupName: string;
  exchangeDate: string;
  budget: string;
  currency: string;
  location: string;
  additionalMessage: string;
  participant: PublicParticipant;
  allNames: string[];
}> {
  const res = await fetch(
    `/api/draws/${encodeURIComponent(code)}/participant/${encodeURIComponent(token)}`
  );
  return handleJson(res);
}

export async function apiRevealParticipant(
  code: string,
  payload: { participantId?: string; participantToken?: string }
): Promise<RevealResult> {
  const res = await fetch(`/api/draws/${encodeURIComponent(code)}/reveal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<RevealResult>(res);
}

export async function apiGetSavedReceipt(
  code: string,
  payload: { participantId: string; receiptToken: string }
): Promise<RevealResult> {
  const res = await fetch(`/api/draws/${encodeURIComponent(code)}/receipt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<RevealResult>(res);
}

export async function apiUpdateWishlist(
  code: string,
  payload: { participantId: string; receiptToken: string; wishlist: string }
): Promise<{ participantId: string; myWishlist: string }> {
  const res = await fetch(`/api/draws/${encodeURIComponent(code)}/wishlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson(res);
}

export async function apiGetAdminDraw(code: string, adminToken: string): Promise<AdminDraw> {
  const res = await fetch(
    `/api/draws/${encodeURIComponent(code)}/admin/${encodeURIComponent(adminToken)}`
  );
  return handleJson<AdminDraw>(res);
}

export async function apiUnlockParticipant(
  code: string,
  adminToken: string,
  participantId: string
): Promise<AdminDraw> {
  const res = await fetch(
    `/api/draws/${encodeURIComponent(code)}/admin/${encodeURIComponent(adminToken)}/unlock`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantId }),
    }
  );
  return handleJson<AdminDraw>(res);
}

export async function apiReshuffleDraw(code: string, adminToken: string): Promise<AdminDraw> {
  const res = await fetch(
    `/api/draws/${encodeURIComponent(code)}/admin/${encodeURIComponent(adminToken)}/reshuffle`,
    {
      method: 'POST',
    }
  );
  return handleJson<AdminDraw>(res);
}

export async function apiDeleteDraw(code: string, adminToken: string): Promise<void> {
  const res = await fetch(
    `/api/draws/${encodeURIComponent(code)}/admin/${encodeURIComponent(adminToken)}`,
    {
      method: 'DELETE',
    }
  );
  await handleJson(res);
}
