// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WelcomePanel } from '../components/WelcomePanel';
import { SiteLanguageController } from '../components/SiteLanguageController';
import { SITE_KM_DICTIONARY, setStoredSiteLang } from '../lib/siteLanguage';

const km = (key: string) => SITE_KM_DICTIONARY[key];

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('cm-archive-language', 'km');
  document.body.innerHTML = '';
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.documentElement.lang = 'en';
});

describe('welcome panel Khmer translation', () => {
  it('translates the desktop terminal, mission details and restores English', async () => {
    const { container } = render(
      <>
        <SiteLanguageController pageId={null} />
        <WelcomePanel onStartExploring={() => undefined} />
      </>,
    );
    await new Promise((r) => setTimeout(r, 300));

    expect(document.querySelector('.cmc-welcome-terminal__eyebrow')?.textContent).toBe(km('CREATIVE MINDS NETWORK'));
    expect(document.querySelector('.cmc-welcome-terminal h2')?.textContent).toContain(km('Welcome to'));
    expect(document.querySelector('.cmc-welcome-terminal__tagline')?.textContent).toBe(km('Explore. Discover. Learn. Create.'));
    const paragraphs = [...document.querySelectorAll('.cmc-welcome-terminal__copy p')].map((p) => p.textContent);
    expect(paragraphs[0]).toBe(km('Creative Minds is an interactive educational platform where curiosity meets innovation.'));
    expect(paragraphs[1]).toMatch(/^[\u1780-\u17FF]/);
    expect(paragraphs[2]).toBe(km('Our mission is to make learning engaging, accessible, and meaningful for everyone.'));
    expect(document.querySelector('.cmc-welcome-primary')?.textContent).toContain(km('Start exploring'));
    expect(document.querySelector('[aria-controls="cmc-welcome-mission-desktop"]')?.textContent).toContain(km('Discover our mission +')?.replace(' +', ''));

    // Mission details (initially hidden) translate too.
    const toggle = container.querySelector('[aria-controls="cmc-welcome-mission-desktop"]');
    fireEvent.click(toggle as Element);
    await new Promise((r) => setTimeout(r, 300));
    const detailsText = document.getElementById('cmc-welcome-mission-desktop')?.textContent ?? '';
    expect(detailsText).toContain(km('NETWORK BRIEFING · 01'));
    expect(detailsText).toContain(km('Our mission'));
    expect(detailsText).toContain(km('Interactive educational experiences'));
    expect(detailsText).toContain(km('What you can explore'));
    expect(detailsText).not.toContain('What you can explore');

    // Switching back to English restores the exact originals.
    setStoredSiteLang('en');
    await new Promise((r) => setTimeout(r, 300));
    expect(document.querySelector('.cmc-welcome-terminal__eyebrow')?.textContent).toBe('CREATIVE MINDS NETWORK');
    expect(document.querySelector('.cmc-welcome-terminal__tagline')?.textContent).toBe('Explore. Discover. Learn. Create.');
  });
});
