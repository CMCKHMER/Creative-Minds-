# Student Mode

A simplified, distraction-free interface over the existing site — an
alternative shell, not a rebuild. While it is on, the same lazy page
components render inside a plain frame: no navigation sphere, no ticker, no
floating panels, no particles. Every access gate of the embedded components
keeps working unchanged, and switching modes never touches progress,
assignments or authentication.

## The three modes

| Mode | What it is | Where it lives |
| --- | --- | --- |
| Standard Website Mode | The existing site, byte-for-byte unchanged | `App.tsx` standard shell |
| Student Mode | Dashboard of six learning cards + simple top nav | `src/student-mode/StudentModeShell.tsx` |
| Focus Mode | One activity only, with Back / Exit Focus Mode | same shell, `data-student-focus` |

Focus Mode is a layer inside Student Mode: it can be opened from the "Focus"
button on any open activity, and teachers can require it for assigned
activities (the dashboard then opens those straight into Focus Mode).

## How it fits the existing architecture

- **Routing**: the site's existing hash router (`lib/sitePages.ts`) keeps
  working. Student Mode reads the same resolved route through a prop from
  `App.tsx` and renders permitted pages through the same `sectionBody`
  pipeline — the components are the very same lazy chunks the standard site
  uses, so nothing is duplicated.
- **Roles**: the provider uses `hooks/useFirebaseAuth` (the existing
  Firebase REST session) and `lib/gameAccess.ts` helpers. A verified,
  email-verified student account starts in Student Mode automatically; an
  explicit choice (stored preference) always wins. Teachers, admins,
  pending teachers and guests keep the standard site.
- **Permissions**: Student Mode is an allowlist, never a bypass. Only the
  dashboard's routes can open inside it (`isStudentRoute`); teacher tools,
  the Studio, the planner, live results, users-admin and marketing pages
  show a "not part of Student Mode" notice instead. Components that gate
  themselves (member tests, teacher keys, RoleGate) keep gating.
- **Progress**: `hooks/useProgress` sits above both shells, so XP, streaks
  and achievements accrue identically in every mode and nothing resets on a
  mode switch.
- **Auth prompts**: embedded gated components raise the site-wide
  `authPrompt` event; the shell shows the same `TeacherPassModal`.

## Teacher controls

Verified teachers (and the site admin) get a dedicated Settings view
(`isTeacher` from the provider): a gear button in the top bar and a Settings
entry in the learning menu open it, so the student dashboard itself stays
clean. They can:

- switch each of the five tool groups on/off (My Lessons, My Assignments,
  Learning Activities, Science Laboratory, Reading Materials);
- mark specific activities as *Focus required* (deep links to them open in
  Focus Mode; the student can still leave Focus Mode afterwards — no trap);
- reach progress monitoring through the existing systems ("Monitor in
  Standard Mode" hands over to Live class results / Daily assessment
  records — no new monitoring stack was built).

Writes go through `writeTeacherConfig`, which refuses guests, students and
unverified teachers. The configuration is stored per browser
(`cmc-student-mode-teacher-config`) and syncs across open tabs via the
`cmc-student-mode-changed` event; server-side teacher content stays gated by
the Firestore rules exactly as before. A Firestore-backed config is the
natural next step when classes should share one setting.

## Entry points

- Account menu → "Student Mode (distraction-free)" (`Navbar.tsx` fires the
  `cmc-student-mode-request` event; the provider reacts).
- Automatic for verified student accounts without a stored preference.
- Inside Student Mode: "Standard Mode" in the top bar returns to the full
  site at the current page.

## Performance notes

While Student Mode is active the decorative layer is simply not mounted
(three.js sphere, world explorer, ticker, particles, transit overlays), which
removes the heaviest rendering work on classroom devices. On top of that,
`student-mode.css` clamps animations and transitions, and forbids
`text-shadow`/`box-shadow`/`will-change` inside the shell. No decorative
assets are downloaded because their components never mount.

## Files

- `src/student-mode/studentMode.ts` — pure rules: allowlist, six cards,
  teacher config (read/write/normalize), mode default per session.
- `src/student-mode/StudentModeContext.tsx` — provider: mode state,
  auto-selection, cross-tab sync, focus state.
- `src/student-mode/StudentModeShell.tsx` — the interface: top bar,
  dashboard, page view, Focus Mode, teacher panel.
- `src/student-mode/student-mode.css` — scoped, theme-aware styles
  (light/dark via the site-wide `html.light` switch) + motion clamps.
- `src/App.tsx` — provider mount, lazy shell import, the swap branch and
  the `renderStudentRoute` bridge (standalone pages dispatched by record).
- `src/components/Navbar.tsx` — account-menu entry.
- Tests: `src/tests/studentMode.test.ts` (rules) and
  `src/tests/studentModeShell.test.tsx` (interface, permissions, focus).

## Storage keys

| Key | Meaning |
| --- | --- |
| `cmc-student-mode` | Explicit Standard/Student choice (`{"mode":…}`) |
| `cmc-student-mode-teacher-config` | Teacher-managed tool switches + focus list |
| `cmc-student-mode-changed` (event) | Change signal for the provider and other tabs |
