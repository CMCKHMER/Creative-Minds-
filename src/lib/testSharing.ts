import type { RestoredSession } from './firebaseAuth';

/**
 * UI gate for Bi-Weekly test sharing and private assignments.
 *
 * A teacher role alone is not enough: pending/revoked sessions, expired
 * tokens, and accounts without the explicit verified-teacher grant must not
 * be offered share links. Firestore remains the final authority; this check
 * only prevents the browser from presenting the sharing controls to an
 * account that cannot use them.
 */
export function canShareBiweeklyTests(session?: RestoredSession | null): boolean {
  return Boolean(
    session?.idToken
    && session.localId
    && session.emailVerified
    && !session.isExpired
    && !session.isRevokedTeacher
    && (session.isAdmin || !session.isPendingTeacher)
    && session.role === 'teacher'
    && session.teacherVerified,
  );
}
