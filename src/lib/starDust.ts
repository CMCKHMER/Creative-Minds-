// Star Dust is an integer-only, non-transferable account balance. This module
// is deliberately read-only: only the Admin-SDK Cloud Function may mint
// points, from a server-created verified_activity_completions receipt.
import { getProjectId, getValidIdToken } from './firebaseAuth';

export interface StarDustWallet {
  balance: number;
  lifetimeEarned: number;
}

export interface StarDustTransaction {
  id: string;
  amount: number;
  activityType: 'assignment' | 'learning-game';
  activityId: string;
  createdAt: string;
}

const base = `https://firestore.googleapis.com/v1/projects/${getProjectId()}/databases/(default)/documents`;
const walletPath = (uid: string) => `${base}/star_dust_accounts/${encodeURIComponent(uid)}`;

async function token(): Promise<string> {
  const value = await getValidIdToken();
  if (!value) throw new Error('Sign in with a confirmed account to view Star Dust.');
  return value;
}

function integer(value: unknown): number {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0;
}

export async function loadStarDustWallet(uid: string): Promise<StarDustWallet> {
  const idToken = await token();
  const response = await fetch(walletPath(uid), { headers: { Authorization: `Bearer ${idToken}` } });
  if (response.status === 404) return { balance: 0, lifetimeEarned: 0 };
  if (!response.ok) throw new Error('The Star Dust wallet could not be loaded.');
  const doc = await response.json() as { fields?: Record<string, { integerValue?: string }> };
  return {
    balance: integer(doc.fields?.balance?.integerValue),
    lifetimeEarned: integer(doc.fields?.lifetimeEarned?.integerValue),
  };
}

export async function loadStarDustTransactions(uid: string, pageSize = 25): Promise<StarDustTransaction[]> {
  const idToken = await token();
  const limit = Math.max(1, Math.min(50, Math.floor(pageSize)));
  const response = await fetch(`${walletPath(uid)}/transactions?pageSize=${limit}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error('Star Dust history could not be loaded.');
  const body = await response.json() as { documents?: Array<{ name: string; fields?: Record<string, { integerValue?: string; stringValue?: string; timestampValue?: string }> }> };
  return (body.documents ?? []).map((doc) => {
    const fields = doc.fields ?? {};
    const activityType = fields.activityType?.stringValue;
    if (activityType !== 'assignment' && activityType !== 'learning-game') return null;
    return {
      id: doc.name.split('/').pop() || '',
      amount: integer(fields.amount?.integerValue),
      activityType,
      activityId: fields.activityId?.stringValue || '',
      createdAt: fields.createdAt?.timestampValue || '',
    } satisfies StarDustTransaction;
  }).filter((item): item is StarDustTransaction => item !== null);
}
