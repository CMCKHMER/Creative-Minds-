// Private profile-card customization. This deliberately stays separate from
// Firebase Auth's displayName and the existing user_avatars photo document.
// Profile fields are small, plain text and are private to the account owner.
import { getProjectId, getValidIdToken, isAdminUid } from './firebaseAuth';

export const PROFILE_CARD_THEMES = [
  { id: 'cosmic', label: 'Cosmic', from: '#0b1930', to: '#123848', accent: '#67e8f9' },
  { id: 'nebula', label: 'Nebula', from: '#20143b', to: '#392255', accent: '#c4b5fd' },
  { id: 'aurora', label: 'Aurora', from: '#102d2d', to: '#17443f', accent: '#6ee7b7' },
  { id: 'solar', label: 'Solar', from: '#382313', to: '#50311b', accent: '#fcd34d' },
] as const;

export const PROFILE_CARD_PATTERNS = [
  { id: 'stars', label: 'Stardust' },
  { id: 'orbit', label: 'Orbit' },
  { id: 'grid', label: 'Grid' },
  { id: 'waves', label: 'Waves' },
  { id: 'bloom', label: 'Bloom' },
] as const;
export type ProfileCardPattern = (typeof PROFILE_CARD_PATTERNS)[number]['id'];
export type ProfileCardTheme = (typeof PROFILE_CARD_THEMES)[number]['id'] | 'custom';
export const PROFILE_DISPLAY_NAME_MAX = 40;
export const PROFILE_BIO_MAX = 160;
export const USER_CUSTOMIZATION_EVENT = 'cmc-user-customization-changed';

export interface UserCustomization {
  displayName: string;
  bio: string;
  cardTheme: ProfileCardTheme;
  customStart: string;
  customEnd: string;
  customAccent: string;
  cardPattern: ProfileCardPattern;
}

export const DEFAULT_USER_CUSTOMIZATION: UserCustomization = {
  displayName: '',
  bio: '',
  cardTheme: 'cosmic',
  customStart: '#0b1930',
  customEnd: '#123848',
  customAccent: '#67e8f9',
  cardPattern: 'stars',
};

export function isProfileCardTheme(value: unknown): value is ProfileCardTheme {
  return value === 'custom' || PROFILE_CARD_THEMES.some((theme) => theme.id === value);
}

function safeHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

export function isProfileCardPattern(value: unknown): value is ProfileCardPattern {
  return PROFILE_CARD_PATTERNS.some((pattern) => pattern.id === value);
}

export function parseUserCustomization(raw: unknown): UserCustomization {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_USER_CUSTOMIZATION };
  const value = raw as Record<string, unknown>;
  return {
    displayName: typeof value.displayName === 'string' ? value.displayName.trim().slice(0, PROFILE_DISPLAY_NAME_MAX) : '',
    bio: typeof value.bio === 'string' ? value.bio.trim().slice(0, PROFILE_BIO_MAX) : '',
    cardTheme: isProfileCardTheme(value.cardTheme) ? value.cardTheme : 'cosmic',
    customStart: safeHex(value.customStart, DEFAULT_USER_CUSTOMIZATION.customStart),
    customEnd: safeHex(value.customEnd, DEFAULT_USER_CUSTOMIZATION.customEnd),
    customAccent: safeHex(value.customAccent, DEFAULT_USER_CUSTOMIZATION.customAccent),
    cardPattern: isProfileCardPattern(value.cardPattern) ? value.cardPattern : DEFAULT_USER_CUSTOMIZATION.cardPattern,
  };
}

function withAlpha(hex: string, alpha: number): string {
  const color = safeHex(hex, DEFAULT_USER_CUSTOMIZATION.customAccent);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Safe inline card visuals: colors are strict hex values and patterns are an allowlist. */
export function profileCardVisuals(input: UserCustomization): { backgroundImage: string; borderColor: string; accent: string } {
  const value = parseUserCustomization(input);
  const preset = PROFILE_CARD_THEMES.find((theme) => theme.id === value.cardTheme);
  const from = value.cardTheme === 'custom' ? value.customStart : (preset ?? PROFILE_CARD_THEMES[0]).from;
  const to = value.cardTheme === 'custom' ? value.customEnd : (preset ?? PROFILE_CARD_THEMES[0]).to;
  const accent = value.cardTheme === 'custom' ? value.customAccent : (preset ?? PROFILE_CARD_THEMES[0]).accent;
  const base = `linear-gradient(135deg, ${from}, ${to})`;
  if (value.cardTheme !== 'custom') return { backgroundImage: base, borderColor: `${accent}55`, accent };
  const tint = withAlpha(accent, .22);
  const pattern = value.cardPattern === 'stars'
    ? `radial-gradient(circle at 14% 22%, ${withAlpha(accent, .75)} 0 1px, transparent 1.8px), radial-gradient(circle at 78% 30%, ${withAlpha(accent, .55)} 0 1px, transparent 1.8px), radial-gradient(circle at 56% 78%, ${withAlpha(accent, .5)} 0 1px, transparent 1.8px), `
    : value.cardPattern === 'orbit'
      ? `radial-gradient(ellipse at 50% 50%, transparent 36%, ${tint} 37%, ${tint} 38%, transparent 39%, transparent 52%, ${withAlpha(accent, .13)} 53%, ${withAlpha(accent, .13)} 54%, transparent 55%), `
      : value.cardPattern === 'grid'
        ? `linear-gradient(${withAlpha(accent, .12)} 1px, transparent 1px), linear-gradient(90deg, ${withAlpha(accent, .12)} 1px, transparent 1px), `
        : value.cardPattern === 'waves'
          ? `repeating-radial-gradient(ellipse at 0% 100%, transparent 0 12px, ${withAlpha(accent, .22)} 13px 14px, transparent 15px 28px), `
          : `radial-gradient(circle at 18% 35%, ${tint} 0 12px, transparent 13px), radial-gradient(circle at 80% 68%, ${tint} 0 16px, transparent 17px), `;
  return { backgroundImage: `${pattern}${base}`, borderColor: `${accent}88`, accent };
}

const cacheKey = (uid: string) => `cmc-user-customization:${uid}`;
const documentUrl = (uid: string) =>
  `https://firestore.googleapis.com/v1/projects/${getProjectId()}/databases/(default)/documents/user_customizations/${encodeURIComponent(uid)}`;

export function readCachedUserCustomization(uid: string): UserCustomization {
  if (!uid) return { ...DEFAULT_USER_CUSTOMIZATION };
  try {
    return parseUserCustomization(JSON.parse(localStorage.getItem(cacheKey(uid)) || 'null'));
  } catch {
    return { ...DEFAULT_USER_CUSTOMIZATION };
  }
}

function fromFirestoreFields(fields: Record<string, { stringValue?: string }> | undefined): UserCustomization {
  return parseUserCustomization({
    displayName: fields?.displayName?.stringValue,
    bio: fields?.bio?.stringValue,
    cardTheme: fields?.cardTheme?.stringValue,
    customStart: fields?.customStart?.stringValue,
    customEnd: fields?.customEnd?.stringValue,
    customAccent: fields?.customAccent?.stringValue,
    cardPattern: fields?.cardPattern?.stringValue,
  });
}

function remember(uid: string, value: UserCustomization): void {
  try { localStorage.setItem(cacheKey(uid), JSON.stringify(value)); } catch { /* cache is optional */ }
  try { window.dispatchEvent(new CustomEvent(USER_CUSTOMIZATION_EVENT, { detail: { uid } })); } catch { /* non-DOM */ }
}

async function tokenOrThrow(uid: string): Promise<string> {
  const token = await getValidIdToken({ keepSessionOnUnverified: isAdminUid(uid) });
  if (!token) throw new Error('Your session has ended. Sign in again to edit your profile.');
  return token;
}

export async function loadUserCustomization(uid: string): Promise<UserCustomization> {
  const token = await tokenOrThrow(uid);
  const res = await fetch(documentUrl(uid), { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 404) {
    const empty = { ...DEFAULT_USER_CUSTOMIZATION };
    remember(uid, empty);
    return empty;
  }
  if (!res.ok) throw new Error('Your profile settings could not be loaded. Try again.');
  const doc = await res.json() as { fields?: Record<string, { stringValue?: string }> };
  const value = fromFirestoreFields(doc.fields);
  remember(uid, value);
  return value;
}

export async function saveUserCustomization(uid: string, input: UserCustomization): Promise<UserCustomization> {
  const value = parseUserCustomization(input);
  const token = await tokenOrThrow(uid);
  const fields = {
    uid: { stringValue: uid },
    displayName: { stringValue: value.displayName },
    bio: { stringValue: value.bio },
    cardTheme: { stringValue: value.cardTheme },
    customStart: { stringValue: value.customStart },
    customEnd: { stringValue: value.customEnd },
    customAccent: { stringValue: value.customAccent },
    cardPattern: { stringValue: value.cardPattern },
    updatedAt: { timestampValue: new Date().toISOString() },
  };
  const res = await fetch(documentUrl(uid), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(res.status === 403
    ? 'The server denied this profile update. Your account may not have permission to save profile changes yet. Refresh and try again; if it continues, contact the site administrator.'
    : 'Your profile could not be saved. Try again.');
  remember(uid, value);
  return value;
}
