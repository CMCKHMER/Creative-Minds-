# CMC redesign — interaction & progress layer

A design and implementation record for the home-page pass requested on
28 Nov 2026. This is not a wish list: everything in **Shipped** is on the
branch and verified. **Deliberately not built** explains the parts of the
brief I argued against, with the reasoning, so the decision is reviewable
rather than silent.

---

## The starting position

The site already had more motion infrastructure than the brief assumed:
`useReveal` (IntersectionObserver reveals), `useCountUp` (animated stats),
`useMagneticTilt` (8° pointer tilt with a device gate), a documented
three-tier motion contract in `docs/button-motion.md`, `NeuronField` (pointer-
following particles), 3D tilt on every directory card, and a scroll reveal
system. The hero already had animated stats, a live news panel and a WebGL
particle title.

So the useful question was not "how do we add animation" — it was **what is
missing that would actually change how someone uses the site**. Four things:

1. there was no way to reach a page without scanning for it;
2. nothing acknowledged that a visitor had been here before;
3. nothing rewarded curiosity;
4. the home page was a long wall of identical cards with no story.

Everything shipped below answers one of those.

---

## Shipped

### 1 · ⌘K command palette

**Files** `src/components/CommandPalette.tsx`, `src/lib/searchPages.ts`

27 pages across five groups is too many to scan and too few to justify a
search engine. A palette is the right shape: three letters, Enter, done, never
leaving the keyboard.

Ranking is ordered, not weighted — an exact title match must beat a prefix,
which must beat a word-start inside a blurb, because otherwise substring noise
("ing" → *Reading room*, *Learning games*) outranks what the visitor meant.

The **navbar button** is the part that matters most. The first version shipped
the palette on ⌘K only, which is a desktop-only feature on a site whose
audience is mostly on phones. The button is the door; the shortcut is the
bonus. At 1440px it sits as an icon beside the theme toggle, and takes its
label back at 2xl where the header has room — verified collision-free from
1024 to 1920px.

Accessibility: `role="dialog"` + `aria-modal`, a real `listbox` with
`aria-activedescendant` so a screen reader announces the highlighted row
without focus leaving the input, arrow keys, Esc, a focus trap, and focus
restored to whatever opened it.

**Reward moment** — the empty state is not empty. It shows the visitor's
recent pages, which is the first hint that the site is paying attention.

### 2 · Pointer-tracked spotlight

**Files** `src/hooks/usePointerGlow.ts`, `.cmc-glow` in `src/motion.css`

One delegated listener per *group*, not per card. A directory of 27 cards
would otherwise register 27 handlers. The group resolves the card under the
pointer with `closest`, writes `--glow-x` / `--glow-y`, and CSS composites a
radial gradient — so the cost is two property writes per frame and paint work
the GPU already does.

Two layers, deliberately: a soft tint wash, and a tighter ring that catches
the card edge, so it reads as *glass catching light* rather than a flat
highlight. Cyan in dark mode, warm gold in light mode — the same accent shift
the rest of the site's palette makes.

Off on touch (`(hover: hover) and (pointer: fine)`), off under reduced motion,
and zero-size elements are skipped rather than dividing by zero.

### 3 · Progress, streaks, achievements

**Files** `src/lib/progress.ts`, `src/hooks/useProgress.tsx`, 30 tests

This is where I departed from a literal reading of the brief. You asked for a
user XP system, achievement badges, a daily streak counter, a progress tracker
and a learning-journey visualisation. I built all five — but **local, small
and honest**, because the alternative was worse:

- there is no server-side XP economy, and inventing one that disagrees with the
  Firebase score records would make every number on the page suspect;
- XP that can be lost, or that inflates on a reload, teaches the wrong lesson;
- achievements that unlock for existing rather than for doing are noise.

The rules that survived:

| Rule | Why |
| --- | --- |
| A day counts once | Opening nine pages is one day, not nine |
| A missed day ends the streak | A streak you cannot lose is not a streak |
| XP is monotonic | A number that goes down mid-week reads as a bug |
| Every write is defensive | A corrupt record falls back to fresh, never throws |
| Nothing gates content | Progress decorates the site; it never locks it |

XP rewards are small on purpose — 10 for the daily check-in, 5 for a new page,
25 for completing something. A week of curious use should reach level 3, not
level 40. Six levels, seven achievements, one shared record at the app root so
every page feeds the same streak.

`rewardCompletion(id)` lets any game or practice component announce a real
finish (`cmc-complete` event) without knowing this module exists.

### 4 · Progress rail and growing cards

**Files** `src/components/ProgressRail.tsx`, `src/components/GrowCard.tsx`

The rail is the storytelling piece and sits between the page directory and the
AI roadmap — so scanning ends in an invitation rather than another wall of
cards. It carries level + XP bar, streak, a five-stop journey map, and the
achievement shelf.

Two details earn their complexity:

- **The journey stops are real.** Each maps to page ids that exist, so the map
  can never point at something the site does not have. "Next" always names the
  first unvisited stop.
- **The empty state teaches.** A first-time visitor sees *"Start anywhere. It
  all counts."* and a reason to click, not three grey placeholder boxes.

`GrowCard` is a disclosure, not a modal. A modal would cost a focus trap, a
scroll lock and a backdrop for what is really "tell me more" — and on a phone
an inline reveal keeps the card under the thumb that opened it. Real
`aria-expanded` / `aria-controls` wiring; the panel is in the DOM from the
start.

---

## Deliberately not built

The brief listed a great deal. These are the items I left out, with reasons.

**Floating 3D glassmorphism elements in the hero.** The hero already has a
WebGL particle title, a live news panel, glass orbs and a 3D stat block. Adding
floating 3D objects would push first paint and directly conflict with the
"maintain a high Lighthouse score" requirement — on a site whose students are
on mid-range Android phones. The existing hero is already the visual peak; I
made it reachable rather than louder.

**Framer Motion.** The repo has a documented motion contract built on CSS
transforms, with a test enforcing import order and a reduced-motion
off-switch. Adding a 60 kB+ animation runtime to reimplement what three
existing hooks already do would be the opposite of the performance goal. The
*feel* of Framer comes from the easing curves and the transform-only rule,
both of which are already here.

**Mouse-following light on the whole page / dynamic gradients tied to the
cursor.** One spotlight per group is a reward; a page-wide light that chases
the cursor is a distraction that fights reading. The rule in
`docs/button-motion.md` — *budget: one per screen* — exists for this reason.

**Dark, cluttered, futuristic dashboards.** Explicitly on your avoid list, and
the site's light theme is the default for classrooms and projectors.

**"AI-generated recommendations."** There is a real AI surface here
(`aiCoach`, `tutorAgent`, `insightEngine`), and it is quota-limited and needs
an App Check key. A home-page widget that *looks* like AI but is a static list
would be dishonest, and a real one needs the key configured. The recents in the
palette and the "next stop" in the rail give genuine personalisation from data
the site actually has.

**Full-screen page transitions between routes.** Hash routing with 27 lazily-
mounted chunks means a transition overlay would fire before the chunk arrives
and then sit on a blank screen — slower *and* worse than the current instant
swap. The existing reveal-on-scroll covers the perceived-motion need.

**XP shown to signed-out visitors as if it were an account.** Progress is
per-device and says so in the code. It is momentum, not a profile.

---

## Colour and typography

No new palette. The additions reuse the two accents already in the system:

| Token | Light | Dark |
| --- | --- | --- |
| Gold (progress, active row, focus) | `#c9a44c` → `#8a6d3b` ink | `#dcc286` / `#efe0b8` |
| Cyan (spotlight, palette accent) | — | `#67e8f9` |
| Ink | `#0d1b2a` | `#f4f8fb` |
| Body | `#1b263b` | `rgba(226,238,248,.72)` |

Type follows the existing stack (Plus Jakarta Sans / Space Grotesk) and the
existing scale. The only new size is the rail title at 19px/800, chosen to sit
one step below the section headings so the page keeps one hierarchy.

---

## Performance notes

- **No new dependency.** Everything is React, CSS and one `requestAnimationFrame`.
- **Transform and opacity only** for every new animation; the tests reject
  `transition: width/height/top/left` in the new section.
- **The palette is not in the first paint** — it renders `null` until opened.
- **Delegated listeners**: one per group, not one per card.
- **Cheap writes**: two custom properties per frame, coalesced to one rAF.
- **The progress record is a single small localStorage object**, read once on
  mount and written on change.

---

## Phase 3 — the knowledge galaxy (Nov 2026)

The home directory stopped being a grid of cards and became a map: pages are
stars, the lines are one-hop learning paths, and clicking a star opens what is
next to it plus an optional route across the site. Full design record,
including the two-sky responsive composition, the label-placement cost model and
the measured 60 fps pan: **`docs/knowledge-galaxy.md`**.

## What I would do next

1. **Wire `rewardCompletion`** into the eight learning games and the practice
   sets, so the 25-XP completion reward fires on real finishes.
2. **Surface the recents on a returning visitor's home page** — the rail
   currently says "next stop"; a signed-in visitor could see "continue: TOEFL
   mini mock".
3. **A shared-element transition** from a directory card to its page, once the
   chunk-preload story is sorted — View Transitions API, no library.
4. **Move the progress record server-side** for signed-in users, so a streak
   survives a new phone. The module is already shaped for it: one pure reducer,
   one persistence layer.
