import { describe, expect, it } from 'vitest';
import { SITE_KM_DICTIONARY } from '../lib/siteLanguage';

/**
 * Audit pins for the site-wide Khmer option: every card, ticker and chrome
 * surface must have its exact English strings in the dictionary (with real
 * Khmer values), while the excluded bi-weekly / Kid / GEP-ISEC names stay out.
 */

const KHMR = /[\u1780-\u17FF]/;

const REQUIRED_KEYS: Record<string, string[]> = {
  'welcome panel': [
    'CREATIVE MINDS NETWORK',
    'Welcome to',
    'Explore. Discover. Learn. Create.',
    'Start exploring',
    'Discover our mission +',
    'NETWORK BRIEFING · 01',
    'Our mission',
    'What you can explore',
    'How to navigate',
    'Our vision',
  ],
  'announcement smart card': [
    'Latest announcements',
    'Pinned',
    'Open announcements →',
    'New announcement',
    'Dismiss announcement card',
    'Previous announcement',
    'Next announcement',
    'Open the announcements area',
  ],
  'live activity ticker': [
    'Universe Activity',
    'Network activity',
    'Teacher activity',
    'This session',
    'Public dispatch',
    'Featured dispatch',
    'recorded practice submission today',
    'recorded practice submissions today',
    'recorded practice submission in the last 7 days',
    'recorded practice submissions in the last 7 days',
    'total recorded public submission',
    'total recorded public submissions',
    'public assignment submission in the last 7 days',
    'public assignment submissions in the last 7 days',
    'Activity totals temporarily unavailable',
    'Teacher rankings not available yet',
    'A classroom was created in this session',
    'Practice (7d)',
    'All-time public',
    'Practice today',
    'Assignments (7d)',
    'Open teacher access',
    'Live activity ticker',
    'Dismiss Universe Activity',
  ],
  'spotlight carousel': [
    'CMC SPOTLIGHT',
    'CMC Spotlight',
    'Discover',
    'Center spotlight',
    'Move aside',
    'Minimize Spotlight',
    'Return Spotlight to dock',
    'Previous spotlight',
    'Next spotlight',
    'Choose spotlight',
    'Pause spotlight rotation',
    'Resume spotlight rotation',
  ],
  'account menu + flight log': [
    'Your account',
    'Customize profile card',
    'Change profile picture',
    'Add a profile picture',
    'Member practice room',
    'Simple Mode',
    'Teacher Tools (Dice, Wheel, Studio)',
    'Users & Teacher Verification',
    'Confirm account type',
    'Sign out',
    'Sign up free',
    'Flight log',
    'Knowledge Energy',
    'Intelligence Score',
    'Neural Rank',
    'Discovery Level',
    'Event Horizon',
    'Cadet',
    'Navigator',
  ],
  'phase-1 home cockpit': [
    'CMC · KNOWLEDGE NETWORK',
    'THE EDUCATION INTERNET',
    'Explore Galaxy',
    'Linked destinations',
    'Cambodia education',
    'KHMER HISTORY ARCHIVE',
    'INTELLIGENCE SYSTEMS',
    'Heritage & Civilization',
    'Enter destination',
    'Open CMC Core',
    'Ask CMC Core',
    'Zoom in',
    'Zoom out',
  ],
  'sphere frame + page bar': [
    'Explore Creative Minds Network sections',
    'Holographic sphere navigation for Creative Minds Network',
    'This page',
  ],
  'simple mode': [
    'Learning menu',
    'Student navigation',
    'Close navigation',
    'Open navigation',
    'Learning areas',
    'All site pages',
    'My Progress',
    'Simple Mode — a quiet place to learn.',
    'My Lessons',
    'My Assignments',
    'Learning Activities',
    'Science Laboratory',
    'Reading Materials',
    'Dashboard',
    'Exit Focus Mode',
    'Focus mode controls',
    'Simple Mode dashboard',
    'Standard Mode',
    'Welcome to Simple Mode',
    'Continue learning',
    'Start your learning journey',
    'Jump back in',
    'Everything in one place',
    'Your learning record',
    'Achievements',
    'XP earned',
    'Regular site · your privileges',
    'No destinations are available for this account status.',
    'Your access',
    'Account & privileges',
    'Browse all site pages',
    'Student access',
    'Page unavailable in Simple Mode',
    'Admin only',
    'Teacher only',
    'View account / sign in',
    'Simple Mode teacher settings',
    'Save settings',
    'Monitor in Standard Mode',
    'Saved. Students see the new selection right away.',
    'Grade pathways and class materials for your program.',
    'Worksheets and homework by grade',
    'Your teacher has turned this off for now.',
    '— your progress saves automatically.',
    'Loading your activity…',
    'Learning activity',
    'Use the Dashboard button above to switch activities.',
    'News',
    'Tests & practice',
    'Programs & materials',
    'The same destinations as Standard Mode, filtered by your account. Public and member pages keep their existing sign-in and download rules.',
  ],
};

describe('Khmer dictionary coverage audit', () => {
  for (const [surface, keys] of Object.entries(REQUIRED_KEYS)) {
    it(`covers ${surface}`, () => {
      for (const key of keys) {
        const value = SITE_KM_DICTIONARY[key];
        expect(value, `missing dictionary entry for: ${key}`).toBeDefined();
        expect(value, `entry for "${key}" has no Khmer text`).toMatch(KHMR);
      }
    });
  }

  it('keeps the excluded bi-weekly, Kid and GEP/ISEC names out of the dictionary', () => {
    const excluded = [
      'TOEFL ITP planner',
      'Kid 5\u201312 pathway',
      'GEP & ISEC',
      'TOEFL ITP Bi-Weekly Planner',
      'GEP Level 9 · World Class 1',
    ];
    for (const name of excluded) {
      expect(SITE_KM_DICTIONARY[name], `excluded name leaked into dictionary: ${name}`).toBeUndefined();
    }
  });
});
