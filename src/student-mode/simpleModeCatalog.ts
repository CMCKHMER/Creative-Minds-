/*
 * Simple Mode's regular-site destination inventory and role-aware access
 * rules. This module is pure data/logic: the shell renders the existing page
 * components, while this module decides which destinations may be offered.
 *
 * SITE_PAGES remains the canonical SPA route map. The entries below are the
 * existing standalone/static destinations that live outside that map; they
 * are included here so Simple Mode does not silently become a smaller site.
 */

import {
  hasActiveAccount,
  hasVerifiedTeacherAccess,
  isAwaitingTeacherVerification,
} from '../lib/gameAccess';
import type { RestoredSession } from '../lib/firebaseAuth';
import {
  KHMER_SUBJECT_PAGES,
  SITE_PAGES,
  TEACHER_COMMAND_CENTER_PAGE,
  TEACHER_COMMAND_CENTER_ROUTE,
  findPage,
  type PageGroupId,
  type PageIcon,
} from '../lib/sitePages';
import { getWorldDestination } from '../lib/educationalWorlds';

export type SimpleModeAccess = 'public' | 'member' | 'teacher' | 'admin';
export type SimpleModeDestinationKind = 'spa' | 'static' | 'handoff';

export interface SimpleModeDestination {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
  readonly group: PageGroupId;
  readonly icon: PageIcon;
  /** SPA routes render in App; static routes use their existing HTML page. */
  readonly kind: SimpleModeDestinationKind;
  /** Null for SPA routes; static/handoff entries retain their real URL. */
  readonly href: string | null;
  readonly access: SimpleModeAccess;
  /** The regular site's public badge, which can differ from route access. */
  readonly badge?: 'Teachers' | 'Members' | 'Admin';
  readonly aliases?: readonly string[];
}

/** Complete workspaces reserved for verified teachers/admins. The two
 *  `badge: 'Teachers'` SPA pages are deliberately not listed here: their
 *  Standard Mode bodies include public descriptions/locked previews, and
 *  their own components enforce the teacher-only workspaces and downloads. */
const TEACHER_ONLY_SPA_ROUTES: ReadonlySet<string> = new Set([
  'teacher-tools',
]);

const ADMIN_ONLY_SPA_ROUTES: ReadonlySet<string> = new Set(['users-admin']);
const MEMBER_SPA_ROUTES: ReadonlySet<string> = new Set(['toefl-mini-test']);

function spaAccess(id: string): SimpleModeAccess {
  if (ADMIN_ONLY_SPA_ROUTES.has(id)) return 'admin';
  if (TEACHER_ONLY_SPA_ROUTES.has(id)) return 'teacher';
  if (MEMBER_SPA_ROUTES.has(id)) return 'member';
  return 'public';
}

const SPA_DESTINATIONS: readonly SimpleModeDestination[] = SITE_PAGES.map((page) => ({
  id: page.id,
  title: page.title,
  blurb: page.blurb,
  group: page.group,
  icon: page.icon,
  kind: 'spa',
  href: null,
  access: spaAccess(page.id),
  badge: page.badge,
  aliases: page.aliases,
}));

/** Build a static entry from the existing educational-world registry. The
 *  registry already owns the Khmer and science URLs, avoiding a second set of
 *  silently drifting paths. */
function worldStatic(
  id: string,
  options: {
    group?: PageGroupId;
    icon?: PageIcon;
    access?: SimpleModeAccess;
    aliases?: readonly string[];
    title?: string;
    blurb?: string;
    href?: string;
  } = {},
): SimpleModeDestination {
  const world = getWorldDestination(id);
  const subject = Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)
    ? KHMER_SUBJECT_PAGES[id]
    : undefined;
  return {
    id,
    title: options.title ?? world?.title ?? subject?.title ?? id,
    blurb: options.blurb ?? world?.description ?? 'Existing Creative Minds destination.',
    group: options.group ?? 'programs',
    icon: options.icon ?? 'library',
    kind: 'static',
    href: options.href ?? world?.href ?? subject?.href ?? null,
    access: options.access ?? 'public',
    aliases: options.aliases,
  };
}

function staticDestination(
  id: string,
  title: string,
  blurb: string,
  group: PageGroupId,
  icon: PageIcon,
  href: string,
  access: SimpleModeAccess = 'public',
  aliases?: readonly string[],
): SimpleModeDestination {
  return { id, title, blurb, group, icon, kind: 'static', href, access, aliases };
}

/**
 * Standalone/static destinations outside SITE_PAGES. Keep this inventory
 * current when a regular-site navigation destination is added. In particular,
 * do not replace it with the old STUDENT_CARDS allowlist.
 */
export const SIMPLE_MODE_STATIC_DESTINATIONS: readonly SimpleModeDestination[] = [
  // Public Khmer History Archive exhibits.
  ...Object.keys(KHMER_SUBJECT_PAGES).map((id) => worldStatic(id)),
  // Public science collection and its existing interactive modules.
  worldStatic('science', {
    icon: 'activity',
    aliases: ['science-lab'],
    blurb: 'Public science reading, observatory, 3D studio and virtual laboratory.',
  }),
  worldStatic('solar-system-observatory', { icon: 'grid' }),
  worldStatic('nova3d-studio', { icon: 'layout' }),
  worldStatic('virtual-science-laboratory', {
    icon: 'activity',
    aliases: ['virtual-science-lab'],
  }),
  // The dedicated speaking and full-exam HTML destinations.
  staticDestination(
    'toefl-speaking-practice',
    'TOEFL iBT Speaking practice',
    'Open the dedicated speaking practice with prompts and local microphone recording.',
    'tests',
    'graduation',
    './toefl-ibt/toeflspeaking-MIGRATED.html',
    'member',
  ),
  staticDestination(
    'toefl-ibt-exam',
    'TOEFL iBT full exam',
    'The standalone four-section TOEFL iBT practice exam.',
    'tests',
    'graduation',
    './toefl-ibt/index.html',
    'member',
  ),
  // Studio's base editor is publicly linked on the main site. Its publishing,
  // live-session, results and answer-key capabilities retain their own gates.
  staticDestination(
    'studio',
    'Creative Minds Studio',
    'Browser-based worksheets, posters, slides and document editing.',
    'classroom',
    'layout',
    './studio/',
    'public',
    ['cm-studio', 'creative-minds-studio'],
  ),
  // These two destinations have explicit teacher gates in their existing HTML.
  staticDestination(
    'biweek-planner',
    'TOEFL ITP Bi-Weekly Planner',
    'The existing eight-week teacher planner and its practice pages.',
    'tests',
    'calendar',
    './biweek-planner/',
    'teacher',
  ),
  {
    id: TEACHER_COMMAND_CENTER_ROUTE,
    title: 'Teacher Command Center',
    blurb: 'The existing classroom operations and performance workspaces.',
    group: 'classroom',
    icon: 'activity',
    kind: 'handoff',
    href: TEACHER_COMMAND_CENTER_PAGE,
    access: 'teacher',
  },
  staticDestination(
    'copyright-notice',
    'Copyright & reuse notice',
    'The existing copyright and reuse notice linked from the site footer.',
    'about',
    'help',
    './copyright-notice.html',
  ),
];

/** Every destination Simple Mode can offer, including the complete SPA map. */
export const SIMPLE_MODE_DESTINATIONS: readonly SimpleModeDestination[] = [
  ...SPA_DESTINATIONS,
  ...SIMPLE_MODE_STATIC_DESTINATIONS,
];

const DESTINATION_BY_ID = new Map<string, SimpleModeDestination>();
for (const destination of SIMPLE_MODE_DESTINATIONS) {
  DESTINATION_BY_ID.set(destination.id, destination);
  for (const alias of destination.aliases ?? []) {
    if (!DESTINATION_BY_ID.has(alias)) DESTINATION_BY_ID.set(alias, destination);
  }
}

/** Resolve a canonical id, an old alias, or a SITE_PAGES alias. */
export function getSimpleModeDestination(id: string): SimpleModeDestination | undefined {
  const direct = DESTINATION_BY_ID.get(id);
  if (direct) return direct;
  const page = findPage(id);
  return page ? DESTINATION_BY_ID.get(page.id) : undefined;
}

/** True for routes that App can render through its hash router. Static HTML
 *  destinations use `href` instead and are not SPA routes. */
export function isSimpleModeSpaRoute(id: string): boolean {
  return id === TEACHER_COMMAND_CENTER_ROUTE || Boolean(findPage(id));
}

export interface SimpleModeAccessOverrides {
  /** An active educator from the secondary member-auth flow. Firebase teacher
   *  verification is still derived independently and is never inferred. */
  memberTeacher?: boolean;
  /** Explicit admin grant; normally read from the Firebase session. */
  admin?: boolean;
}

export interface SimpleModeCapabilities {
  readonly admin: boolean;
  readonly teacher: boolean;
  readonly pending: boolean;
  readonly revoked: boolean;
  /** Pending teacher accounts have no platform access until verification. */
  readonly platformLocked: boolean;
}

export function simpleModeCapabilities(
  session: RestoredSession | null | undefined,
  overrides: SimpleModeAccessOverrides = {},
): SimpleModeCapabilities {
  const admin = Boolean(overrides.admin || session?.isAdmin);
  const pending = isAwaitingTeacherVerification(session);
  const revoked = Boolean(session?.isRevokedTeacher);
  // A secondary educator grant cannot revive a pending/revoked Firebase
  // teacher session. The normal Firebase path remains the authoritative one.
  const memberTeacher = Boolean(overrides.memberTeacher) && !pending && !revoked;
  const teacher = admin || (!revoked && hasVerifiedTeacherAccess(session)) || memberTeacher;
  return { admin, teacher, pending, revoked, platformLocked: pending && !admin };
}

/** Whether a destination may be offered or opened in Simple Mode. Public and
 *  member pages remain renderable for guests so their existing auth gates can
 *  explain the next step; teacher/admin bodies are never rendered without the
 *  corresponding privilege. */
export function canOpenSimpleModeDestination(
  destination: SimpleModeDestination | string,
  session: RestoredSession | null | undefined,
  overrides: SimpleModeAccessOverrides = {},
): boolean {
  const resolved = typeof destination === 'string' ? getSimpleModeDestination(destination) : destination;
  if (!resolved) return false;
  const capabilities = simpleModeCapabilities(session, overrides);
  if (capabilities.platformLocked) return false;
  if (resolved.access === 'admin') return capabilities.admin;
  if (resolved.access === 'teacher') return capabilities.teacher;
  return true;
}

export function canOpenSimpleModeRoute(
  routeId: string,
  session: RestoredSession | null | undefined,
  overrides: SimpleModeAccessOverrides = {},
): boolean {
  if (routeId === 'home') return true;
  return canOpenSimpleModeDestination(routeId, session, overrides);
}

/** The role-filtered directory used by both the sidebar and dashboard. */
export function simpleModeDestinationsForSession(
  session: RestoredSession | null | undefined,
  overrides: SimpleModeAccessOverrides = {},
): readonly SimpleModeDestination[] {
  if (simpleModeCapabilities(session, overrides).platformLocked) return [];
  return SIMPLE_MODE_DESTINATIONS.filter((destination) =>
    canOpenSimpleModeDestination(destination, session, overrides));
}

export interface SimpleModeAccountStatus {
  readonly label: string;
  readonly title: string;
  readonly description: string;
  readonly privileges: readonly string[];
}

/** Human-readable status for the dashboard. Labels mirror the main account
 *  menu while the descriptions make general-user parity explicit. */
export function simpleModeAccountStatus(
  session: RestoredSession | null | undefined,
  overrides: SimpleModeAccessOverrides = {},
): SimpleModeAccountStatus {
  const capabilities = simpleModeCapabilities(session, overrides);
  if (capabilities.admin) {
    return {
      label: 'Admin',
      title: 'Administrator access',
      description: 'Full regular-site access, including admin-only areas.',
      privileges: ['All student and teacher content', 'Teacher tools and downloads', 'Admin user and teacher management'],
    };
  }
  if (capabilities.teacher) {
    return {
      label: 'Verified Teacher',
      title: 'Verified teacher access',
      description: 'The same non-admin teacher privileges as Standard Mode.',
      privileges: ['All student and general-user content', 'Teacher tools, planner and class workspaces', 'Teacher answer keys and downloads'],
    };
  }
  if (capabilities.pending) {
    return {
      label: 'Teacher · Pending',
      title: 'Teacher verification pending',
      description: 'Teacher accounts have no platform access until they are verified.',
      privileges: ['Verification is required before using the platform'],
    };
  }
  if (capabilities.revoked) {
    return {
      label: 'Teacher · Revoked',
      title: 'Teacher access revoked',
      description: 'Teacher privileges were revoked; the account keeps its remaining student/general-user access.',
      privileges: ['Student/general-user content remains available', 'Teacher-only and admin areas remain locked'],
    };
  }
  if (session && !session.emailVerified) {
    return {
      label: 'Unverified',
      title: 'Email verification required',
      description: 'Verify your email before using account-restricted content.',
      privileges: ['Public guest sampling remains available', 'Account content and downloads require verification'],
    };
  }
  if (session && hasActiveAccount(session)) {
    const generalUser = session.accountType === 'user';
    return {
      label: generalUser ? 'User' : 'Student',
      title: generalUser ? 'General user access' : 'Student access',
      description: generalUser
        ? 'General users have the same privileges as student accounts on the main site.'
        : 'Student-accessible content and student-copy downloads are available.',
      privileges: ['Full games, practice tests and student worksheets', 'Student-copy downloads', 'Teacher-only and admin areas remain locked'],
    };
  }
  return {
    label: 'Guest',
    title: 'Guest sampling',
    description: 'Guests can sample selected games and browse public pages; downloads require an account.',
    privileges: ['Limited game samples and public content', 'No downloads', 'Sign in for full student access'],
  };
}
