// Private profile-card customization. This deliberately stays separate from
// Firebase Auth's displayName and the existing user_avatars photo document.
// Profile fields are small, plain text and are private to the account owner.
import { getProjectId, getValidIdToken } from './firebaseAuth';

export const PROFILE_CARD_THEMES = [
  { id: 'cosmic', label: 'Cosmic', from: '#0b1930', to: '#123848', accent: '#67e8f9' },
  { id: 'nebula', label: 'Nebula', from: '#20143b', to: '#392255', accent: '#c4b5fd' },
  { id: 'aurora', label: 'Aurora', from: '#102d2d', to: '#17443f', accent: '#6ee7b7' },
  { id: 'solar', label: 'Solar', from: '#382313', to: '#50311b', accent: '#fcd34d' },
] as const;

export type ProfileCardTheme = (typeof PROFILE_CARD_THEMES)[number]['id'];
export const PROFILE_DISPLAY_NAME_MAX = 40;
export const PROFILE_BIO_MAX = 160;
export const USER_CUSTOMIZATION_EVENT = 'cmc-user-customization-changed';

export interface UserCustomization {
  displayName: string;
  bio: string;
  cardTheme: ProfileCardTheme;
}

export const DEFAULT_USER_CUSTOMIZATION: UserCustomization = {
  displayName: '',
  bio: '',
  cardTheme: 'cosmic',
};

export function isProfileCardTheme(value: unknown): value is ProfileCardTheme {
  return PROFILE_CARD_THEMES.some((theme) => theme.id === value);
}

export function parseUserCustomization(raw: unknown): UserCustomization {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_USER_CUSTOMIZATION };
  const value = raw as Record<string, unknown>;
  return {
    displayName: typeof value.displayName === 'string' ? value.displayName.trim().slice(0, PROFILE_DISPLAY_NAME_MAX) : '',
    bio: typeof value.bio === 'string' ? value.bio.trim().slice(0, PROFILE_BIO_MAX) : '',
    cardTheme: isProfileCardTheme(value.cardTheme) ? value.cardTheme : 'cosmic',
  };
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
  });
}

function remember(uid: string, value: UserCustomization): void {
  try { localStorage.setItem(cacheKey(uid), JSON.stringify(value)); } catch { /* cache is optional */ }
  try { window.dispatchEvent(new CustomEvent(USER_CUSTOMIZATION_EVENT, { detail: { uid } })); } catch { /* non-DOM */ }
}

async function tokenOrThrow(): Promise<string> {
  const token = await getValidIdToken();
  if (!token) throw new Error('Your session has ended. Sign in again to edit your profile.');
  return token;
}

export async function loadUserCustomization(uid: string): Promise<UserCustomization> {
  const token = await tokenOrThrow();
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
  const token = await tokenOrThrow();
  const fields = {
    uid: { stringValue: uid },
    displayName: { stringValue: value.displayName },
    bio: { stringValue: value.bio },
    cardTheme: { stringValue: value.cardTheme },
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
