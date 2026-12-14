import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_USER_CUSTOMIZATION, PROFILE_BIO_MAX, PROFILE_CARD_THEMES, PROFILE_DISPLAY_NAME_MAX,
  isProfileCardTheme, parseUserCustomization,
} from '../lib/userCustomization';

const rules = readFileSync('firestore.rules', 'utf8');
const block = rules.slice(rules.indexOf('match /user_customizations/{uid}'), rules.indexOf('match /star_dust_accounts/{uid}'));
const navbar = readFileSync('src/components/Navbar.tsx', 'utf8');
const modal = readFileSync('src/components/ProfileCardModal.tsx', 'utf8');
const cardCss = readFileSync('src/components/profile-card.css', 'utf8');

describe('private user-card customization', () => {
  it('provides a safe default and a stable set of card themes', () => {
    expect(DEFAULT_USER_CUSTOMIZATION).toEqual({ displayName: '', bio: '', cardTheme: 'cosmic' });
    expect(PROFILE_CARD_THEMES.map(({ id }) => id)).toEqual(['cosmic', 'nebula', 'aurora', 'solar']);
    expect(new Set(PROFILE_CARD_THEMES.map(({ id }) => id)).size).toBe(PROFILE_CARD_THEMES.length);
    expect(isProfileCardTheme('nebula')).toBe(true);
    expect(isProfileCardTheme('untrusted-css')).toBe(false);
  });

  it('trims and caps editable text and rejects an unknown theme', () => {
    const parsed = parseUserCustomization({ displayName: `  ${'N'.repeat(60)} `, bio: ` ${'B'.repeat(200)} `, cardTheme: 'unknown' });
    expect(parsed.displayName).toHaveLength(PROFILE_DISPLAY_NAME_MAX);
    expect(parsed.bio).toHaveLength(PROFILE_BIO_MAX);
    expect(parsed.cardTheme).toBe('cosmic');
    expect(parseUserCustomization(null)).toEqual(DEFAULT_USER_CUSTOMIZATION);
  });

  it('stores private text with a strict allowlist and only owner access', () => {
    expect(block).toContain('allow get: if isVerifiedUser() && request.auth.uid == uid;');
    expect(block).not.toContain('allow list:');
    expect(block).toContain("hasOnly(['uid', 'displayName', 'bio', 'cardTheme', 'updatedAt'])");
    expect(block).toContain('request.resource.data.displayName.size() <= 40');
    expect(block).toContain('request.resource.data.bio.size() <= 160');
    expect(block).toContain("request.resource.data.cardTheme in ['cosmic', 'nebula', 'aurora', 'solar']");
  });

  it('offers a private editable card from desktop and mobile account menus', () => {
    expect(navbar).toContain('data-testid="profile-card-open"');
    expect(navbar).toContain('data-testid="profile-card-open-mobile"');
    expect(navbar).toContain('data-testid="account-profile-card"');
    expect(navbar).toContain('data-testid="account-profile-card-mobile"');
    expect(modal).toContain('data-testid="profile-card-bio"');
    expect(modal).toContain('data-testid="profile-card-save"');
    expect(modal).toContain('role="dialog"');
    expect(cardCss).toContain('html.light .cmc-profile-modal__panel');
    expect(cardCss).toContain('html.light .cmc-profile-card-preview');
    expect(cardCss).toContain('background-color: #09111d !important');
    expect(cardCss).toContain('background-color: #e8eef2 !important');
    expect(cardCss).toContain('.cmc-app [role=\'dialog\'] .cmc-profile-field');
    expect(cardCss).toContain('background-color: #101b29 !important');
    expect(cardCss).toContain('html.light .cmc-app [role=\'dialog\'] .cmc-profile-field');
    for (const theme of ['cosmic', 'nebula', 'aurora', 'solar']) {
      expect(cardCss).toContain(`data-profile-card-theme='${theme}'`);
      expect(cardCss).toContain(`.cmc-profile-theme-choice[data-profile-card-theme='${theme}']`);
    }
    expect(navbar).not.toContain('data-keep-dark data-profile-card-theme');
  });
});
