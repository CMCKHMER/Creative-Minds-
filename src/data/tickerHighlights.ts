export type TickerHighlightBadge = 'NEW' | 'UPGRADED' | 'UPDATED';
export type TickerHighlightAccent = 'cyan' | 'emerald' | 'violet' | 'amber';

export interface TickerHighlight {
  id: string;
  badge: TickerHighlightBadge;
  title: string;
  summary: string;
  href: string;
  accent: TickerHighlightAccent;
  /** Optional filename inside `public/assets/images/` used by Spotlight. */
  image?: string;
}

/**
 * Promoted new and recently upgraded features surfaced right at the front of
 * the homepage Live Activity ticker and automatically synced into the home
 * Spotlight carousel so visitors and teachers always discover recent work.
 * Keep descriptions crisp (~6-10 words) and link every item to a live route
 * (`#...`) or standalone page (`./...html`).
 */
export const TICKER_HIGHLIGHTS: readonly TickerHighlight[] = [
  {
    id: 'wat-phnom-3d',
    badge: 'NEW',
    title: 'Wat Phnom 3D Exhibit',
    summary: 'Explore Daun Penh’s 1372 hill, Naga stairway & Ponhea Yat stupa',
    href: './subjects/wat-phnom-3d.html',
    accent: 'amber',
    image: 'history-horizon.webp',
  },
  {
    id: 'independence-monument-3d',
    badge: 'NEW',
    title: 'Independence Monument 3D',
    summary: 'Vann Molyvann’s 1958 lotus stupa with 100 Nagas & Victory Flame',
    href: './subjects/independence-monument-3d.html',
    accent: 'cyan',
    image: 'history-horizon.webp',
  },
  {
    id: 'cambodia-map-3d',
    badge: 'NEW',
    title: 'Cambodia 3D Spatial Map',
    summary: 'Interactive 3D relief map with real vectors, rivers & era dates',
    href: './subjects/cambodia-map-3d.html',
    accent: 'cyan',
    image: 'history-horizon.webp',
  },
  {
    id: 'cambodia-flag-3d',
    badge: 'NEW',
    title: 'Cambodia 3D Flag Showcase',
    summary: 'Slow-motion silk flag, golden light sweep & Angkor Wat emblem',
    href: './subjects/cambodia-flag-3d.html',
    accent: 'amber',
    image: 'history-horizon.webp',
  },
  {
    id: 'angkor-wat-3d',
    badge: 'UPGRADED',
    title: 'Angkor Wat 3D Reconstruction',
    summary: 'Unified 3D sandstone temple model with reliefs & devatas across archive',
    href: './subjects/angkor-wat-3d.html',
    accent: 'amber',
    image: 'history-horizon.webp',
  },
  {
    id: 'phnom-penh-3d',
    badge: 'NEW',
    title: 'Phnom Penh 3D City Explorer',
    summary: '7 Chaktomuk landmarks with Time Layers, search & guided tour',
    href: './subjects/phnom-penh-3d.html',
    accent: 'cyan',
    image: 'history-horizon.webp',
  },
  {
    id: 'origins-data-lab',
    badge: 'NEW',
    title: 'Khmer Origins Data Lab',
    summary: 'Tonlé Sap monsoon charts & 10-site archaeological atlas',
    href: './subjects/origins-data-lab.html',
    accent: 'emerald',
    image: 'history-horizon.webp',
  },
  {
    id: 'khmer-history-archive',
    badge: 'UPDATED',
    title: 'Khmer History on the Sphere',
    summary: 'Five eras linked from the holographic sphere with Cambodian flag',
    href: './subjects/cambodia-history.html',
    accent: 'amber',
    image: 'history-horizon.webp',
  },
  {
    id: 'science-observatory',
    badge: 'NEW',
    title: 'Science Observatory',
    summary: 'Open interactive explorations across Earth, physics & space',
    href: './subjects/science.html',
    accent: 'cyan',
    image: 'science-observatory.jpg',
  },
  {
    id: 'syntax-clash-rpg',
    badge: 'NEW',
    title: 'Syntax Clash: Cybernetic Breach RPG',
    summary: 'Cyberpunk hacking RPG · 4-phase AI boss & 4 Hacker Academies',
    href: './syntax-clash-pro.html',
    accent: 'cyan',
    image: 'spotlight-lounge.webp',
  },
  {
    id: 'talk-to-me-rpg',
    badge: 'NEW',
    title: 'Talk to me: Srok Speak RPG',
    summary: 'Explore 8 Cambodian zones & speak English with animated NPCs',
    href: './voice-quest.html',
    accent: 'emerald',
    image: 'spotlight-lounge.webp',
  },
  {
    id: 'cryo-vault-lockdown',
    badge: 'UPGRADED',
    title: 'Cryo-Vault Lockdown',
    summary: '3D sci-fi escape redesigned with dark & light glass themes',
    href: './cryo-lockdown.html',
    accent: 'cyan',
    image: 'spotlight-lounge.webp',
  },
  {
    id: 'reason-lab',
    badge: 'UPGRADED',
    title: 'Reason Lab',
    summary: 'Detective case files redesigned with 4 reasoning modes',
    href: './reason-lab.html',
    accent: 'violet',
    image: 'math-horizon.webp',
  },
  {
    id: '30-student-activation-tactics',
    badge: 'NEW',
    title: '30 Student Activation Tactics',
    summary: 'ESL teacher guide + 7-part interactive workshop',
    href: '#library/30-student-activation-tactics',
    accent: 'amber',
    image: 'spotlight-reading.webp',
  },
  {
    id: 'how-to-talk-so-kids-will-listen',
    badge: 'NEW',
    title: 'How to Talk So Kids Will Listen',
    summary: 'Parent & teacher book + 100-item communication workshop',
    href: '#library/how-to-talk-so-kids-will-listen',
    accent: 'amber',
    image: 'spotlight-reading.webp',
  },
  {
    id: 'gep-level-9',
    badge: 'NEW',
    title: 'GEP Level 9 · World Class 1',
    summary: 'Unified teacher book hub covering Units 1–12',
    href: '#gep-isec',
    accent: 'violet',
    image: 'spotlight-teacher.webp',
  },
  {
    id: 'biweek-planner',
    badge: 'UPDATED',
    title: 'TOEFL ITP Bi-Weekly Planner',
    summary: '8-week teacher schedule with new 3D Aii welcome hero',
    href: '#toefl-itp-planner',
    accent: 'emerald',
    image: 'spotlight-toefl.webp',
  },
];
