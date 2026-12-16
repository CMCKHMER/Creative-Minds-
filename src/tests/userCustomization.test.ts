import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_USER_CUSTOMIZATION, PROFILE_BIO_MAX, PROFILE_CARD_PATTERNS, PROFILE_CARD_THEMES, PROFILE_DISPLAY_NAME_MAX,
  isProfileCardTheme, parseUserCustomization, profileCardVisuals,
} from '../lib/userCustomization';

const rules = readFileSync('firestore.rules', 'utf8');
const block = rules.slice(rules.indexOf('match /user_customizations/{uid}'), rules.indexOf('match /star_dust_accounts/{uid}'));
const navbar = readFileSync('src/components/Navbar.tsx', 'utf8');
const modal = readFileSync('src/components/ProfileCardModal.tsx', 'utf8');
const customizationSource = readFileSync('src/lib/userCustomization.ts', 'utf8');
const cardCss = readFileSync('src/components/profile-card.css', 'utf8');

describe('private user-card customization', () => {
  it('provides a safe default and a stable set of card themes', () => {
    expect(DEFAULT_USER_CUSTOMIZATION).toEqual({
      displayName: '', bio: '', cardTheme: 'cosmic', customStart: '#0b1930', customEnd: '#123848', customAccent: '#67e8f9', cardPattern: 'stars',
    });
    expect(PROFILE_CARD_THEMES.map(({ id }) => id)).toEqual(['cosmic', 'nebula', 'aurora', 'solar']);
    expect(new Set(PROFILE_CARD_THEMES.map(({ id }) => id)).size).toBe(PROFILE_CARD_THEMES.length);
    expect(PROFILE_CARD_PATTERNS.map(({ id }) => id)).toEqual(['stars', 'orbit', 'grid', 'waves', 'bloom']);
    expect(isProfileCardTheme('nebula')).toBe(true);
    expect(isProfileCardTheme('custom')).toBe(true);
    expect(isProfileCardTheme('untrusted-css')).toBe(false);
  });

  it('trims text and accepts only safe custom color and pattern values', () => {
    const parsed = parseUserCustomization({
      displayName: `  ${'N'.repeat(60)} `,
      bio: ` ${'B'.repeat(200)} `,
      cardTheme: 'custom',
      customStart: 'red; background:url(evil)',
      customEnd: '#aabbcc',
      customAccent: '#ABCDEF',
      cardPattern: 'untrusted-css',
    });
    expect(parsed.displayName).toHaveLength(PROFILE_DISPLAY_NAME_MAX);
    expect(parsed.bio).toHaveLength(PROFILE_BIO_MAX);
    expect(parsed.cardTheme).toBe('custom');
    expect(parsed.customStart).toBe(DEFAULT_USER_CUSTOMIZATION.customStart);
    expect(parsed.customEnd).toBe('#aabbcc');
    expect(parsed.customAccent).toBe('#ABCDEF');
    expect(parsed.cardPattern).toBe('stars');
    expect(profileCardVisuals({ ...DEFAULT_USER_CUSTOMIZATION, cardTheme: 'custom', cardPattern: 'orbit' }).backgroundImage).toContain('radial-gradient');
    expect(parseUserCustomization(null)).toEqual(DEFAULT_USER_CUSTOMIZATION);
  });

  it('does not mislabel every Firestore permission denial as an email verification failure', () => {
    expect(customizationSource).toContain('The server denied this profile update.');
    expect(customizationSource).not.toContain('Profile changes are available after you confirm your email.');
  });

  it('stores private text with a strict allowlist and only owner access', () => {
    expect(block).toContain('allow get: if request.auth != null && request.auth.uid == uid');
    expect(block).toContain('(isVerifiedUser() || isSiteOwnerAccount())');
    expect(block).not.toContain('allow list:');
    expect(block).toContain('allow get: if request.auth != null && request.auth.uid == uid');
    expect(block).toContain("hasOnly(['uid', 'displayName', 'bio', 'cardTheme', 'customStart', 'customEnd', 'customAccent', 'cardPattern', 'updatedAt'])");
    expect(block).toContain('request.resource.data.displayName.size() <= 40');
    expect(block).toContain('request.resource.data.bio.size() <= 160');
    expect(block).toContain("request.resource.data.cardTheme in ['cosmic', 'nebula', 'aurora', 'solar', 'custom']");
    expect(block).toContain("request.resource.data.cardPattern in ['stars', 'orbit', 'grid', 'waves', 'bloom']");
    expect(block).toContain("request.resource.data.customStart.matches('^#[0-9a-fA-F]{6}$')");
  });

  it('offers a private editable card from desktop and mobile account menus', () => {
    expect(navbar).toContain('data-testid="profile-card-open"');
    expect(navbar).toContain('data-testid="profile-card-open-mobile"');
    expect(navbar).toContain('data-testid="account-profile-card"');
    expect(navbar).toContain('data-testid="account-profile-card-mobile"');
    expect(modal).toContain('data-testid="profile-card-bio"');
    expect(modal).toContain('data-testid="profile-theme-custom"');
    expect(modal).toContain('data-testid="profile-custom-theme-editor"');
    expect(modal).toContain('data-testid={`profile-pattern-${pattern.id}`}');
    expect(modal).toContain('data-testid="profile-card-save"');
    expect(modal).toContain('data-testid="resend-verification-link"');
    expect(modal).toContain('If the original verification link expired');
    expect(modal).toContain('sendEmailVerification(idToken');
    expect(modal).toContain('keepSessionOnUnverified: true');
    expect(modal).toContain('role="dialog"');
    expect(modal).toContain('cmc-profile-field mt-1.5 w-full');
    expect(cardCss).toContain("html:not(.light) .cmc-app [role='dialog'] > .cmc-profile-modal__panel");
    expect(cardCss).toContain('background-image: linear-gradient(155deg, #111d2b 0%, #0a1421 54%, #080f19 100%) !important');
    expect(cardCss).toContain('html.light .cmc-app [role=\'dialog\'] > .cmc-profile-modal__panel');
    expect(cardCss).toContain('background: #101b29 !important');
    expect(cardCss).toContain('html.light .cmc-app [role=\'dialog\'] .cmc-profile-field');
  });
});
