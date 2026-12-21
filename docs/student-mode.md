# Simple Mode

Simple Mode is a simplified, distraction-free interface over the existing
site — an alternative shell, not a rebuild. While it is on, the same lazy
page components render inside a plain frame: no navigation sphere, no
ticker, no floating panels, and no particles. Embedded components keep their
existing access gates, and switching modes never touches progress,
assignments, or authentication.

The visible interface uses **Simple Mode**. Internal identifiers such as
`student-mode`, `StudentModeShell`, and the stored `student` preference value
remain unchanged for compatibility with existing bookmarks, configuration,
and tests.

## The three modes

| Mode | What it is | Where it lives |
| --- | --- | --- |
| Standard Website Mode | The existing site and its regular navigation | `App.tsx` standard shell |
| Simple Mode | Dashboard, full-site directory, and simple top navigation | `src/student-mode/StudentModeShell.tsx` |
| Focus Mode | One activity only, with Back / Exit Focus Mode | Same shell, `data-student-focus` |

Focus Mode is a layer inside Simple Mode. It can be opened from the "Focus"
button on an open activity, and teachers can require it for assigned
activities. Leaving Focus Mode remains available, so the requirement cannot
trap a student in the activity.

## How it fits the existing architecture

- **Routing**: the site's existing hash router (`lib/sitePages.ts`) remains
  the source of truth. Simple Mode recognizes every regular SPA route and
  renders it through the same `sectionBody` pipeline and lazy chunks used by
  Standard Mode. `isStudentRoute` is now route recognition, not a permission
  allowlist.
- **Directory**: **All site pages** provides a role-filtered version of the
  regular-site catalog. It includes the SPA map plus existing standalone and
  static destinations: Khmer subjects, science modules, Studio, the planner,
  TOEFL speaking/full-exam pages, Teacher Command Center, and the copyright
  notice. Static destinations keep their real HTML handoffs instead of being
  incorrectly treated as in-app hashes.
- **Star Atlas**: the top bar can open the existing `CommandPalette` atlas
  overlay. Its destination callback uses the same catalog and role checks as
  the directory; static speaking and Khmer destinations retain their normal
  page gates.
- **Roles**: the provider and catalog use the existing Firebase REST session
  and `lib/gameAccess.ts` helpers. Students and general users have the same
  platform privileges. Verified teachers receive non-admin teacher areas,
  and admins receive admin areas as well. An active educator from the
  secondary member-auth flow can use the same teacher surfaces as the
  existing components.
- **Pending and revoked teachers**: pending teachers retain the global
  verification lock and no platform destinations are offered. Revoked
  teachers keep their remaining student/general-user access but cannot open
  teacher-only workspaces.
- **Component gates**: member tests, teacher keys, RoleGate surfaces, static
  HTML guards, downloads, and Firestore rules remain authoritative. A route
  being recognized or listed does not grant a privilege.
- **Mixed-access pages**: not every page with a Teachers badge is wholly
  teacher-only. `lms-workspace` and `toefl-itp-planner` remain available as
  Standard Mode-style public descriptions/locked previews for students and
  general users; their own components enforce the teacher workspace and
  downloads. Complete teacher workspaces, Teacher Command Center, the
  standalone planner hub, and `users-admin` remain privilege-checked.
  `users-admin` is included in navigation only for admins, matching the
  regular site's admin filtering.
- **Progress**: `hooks/useProgress` sits above both shells, so XP, streaks,
  and achievements accrue identically in every mode and nothing resets on a
  mode switch.
- **Auth prompts**: embedded gated components raise the site-wide
  `authPrompt` event. `App.tsx` mounts the shared account dialog in Simple
  Mode and retains the global pending-teacher gate; the shell does not
  duplicate either overlay.

## Teacher controls

Verified teachers (and the site admin) get a dedicated Settings view
(`isTeacher` from the provider): a gear button in the top bar and a Settings
entry in the learning menu open it, so the dashboard itself stays clean.
They can:

- switch each of the five dashboard tool groups on/off (My Lessons, My
  Assignments, Learning Activities, Science Laboratory, Reading Materials);
- mark specific SPA activities as *Focus required* (deep links to them open
  in Focus Mode; students can still leave afterwards);
- reach progress monitoring through the existing systems ("Monitor in
  Standard Mode" hands over to Live class results / Daily assessment
  records).

Writes go through `writeTeacherConfig`, which refuses guests, students, and
unverified teachers. The configuration is stored per browser
(`cmc-student-mode-teacher-config`) and syncs across open tabs via the
`cmc-student-mode-changed` event; server-side teacher content stays gated by
the Firestore rules exactly as before.

## Entry points

- Account menu → "Simple Mode" (`Navbar.tsx` fires the
  `cmc-student-mode-request` event; the provider reacts).
- Automatic for verified student accounts without a stored preference.
- Inside Simple Mode: **Standard Mode** returns to the full site at the
  current page; **Star Atlas** opens the existing atlas overlay.

## Performance notes

While Simple Mode is active the decorative layer is simply not mounted
(three.js sphere, world explorer, ticker, particles, and transit overlays),
which removes the heaviest rendering work on classroom devices. On top of
that, `student-mode.css` clamps animations and transitions and applies the
site's light/dark theme. Heavy page components and overlays still load on
demand.

## Files

- `src/student-mode/simpleModeCatalog.ts` — destination inventory, route
  recognition, role/access checks, and account-status display data.
- `src/student-mode/studentMode.ts` — pure rules: dashboard cards, teacher
  configuration (read/write/normalize), and mode default per session.
- `src/student-mode/StudentModeContext.tsx` — provider: mode state,
  auto-selection, cross-tab sync, and Focus Mode state.
- `src/student-mode/StudentModeShell.tsx` — the interface: top bar,
  dashboard, full-site directory, page view, Focus Mode, access status, and
  teacher panel.
- `src/student-mode/student-mode.css` — scoped, theme-aware styles and
  motion clamps.
- `src/App.tsx` — provider mount, lazy shell import, Simple Mode swap branch,
  standalone route bridge, shared auth/pending overlays, and atlas palette.
- `src/components/Navbar.tsx` — account-menu entry.
- Tests: `src/tests/studentMode.test.ts` (rules and destination inventory)
  and `src/tests/studentModeShell.test.tsx` (interface, permissions, Focus
  Mode, and atlas entry point).

## Storage keys

| Key | Meaning |
| --- | --- |
| `cmc-student-mode` | Explicit Standard/Simple choice (`{"mode":…}`; the internal value remains `student`) |
| `cmc-student-mode-teacher-config` | Teacher-managed tool switches + Focus list |
| `cmc-student-mode-changed` (event) | Change signal for the provider and other tabs |
