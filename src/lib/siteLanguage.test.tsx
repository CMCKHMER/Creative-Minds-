// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  applySiteLanguage,
  LANG_EXCLUDED_PAGES,
  SITE_KM_DICTIONARY,
  SITE_LANG_STORAGE_KEY,
  setStoredSiteLang,
} from './siteLanguage';
import { LanguageToggle } from '../components/LanguageToggle';
import { SiteLanguageController } from '../components/SiteLanguageController';

beforeEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = '';
  document.documentElement.lang = 'en';
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.body.classList.remove('cmc-lang-km');
});

describe('site Khmer language option', () => {
  it('shares the archive storage key so the choice carries across', () => {
    expect(SITE_LANG_STORAGE_KEY).toBe('cm-archive-language');
    setStoredSiteLang('km');
    expect(window.localStorage.getItem('cm-archive-language')).toBe('km');
  });

  it('translates dictionary strings and restores the English on switch back', () => {
    document.body.innerHTML = '<p id="x">Assessments</p><p id="y">Start exploring</p>';
    applySiteLanguage('km');
    expect(document.getElementById('x')?.textContent).toBe(SITE_KM_DICTIONARY['Assessments']);
    expect(document.getElementById('y')?.textContent).toBe(SITE_KM_DICTIONARY['Start exploring']);
    expect(document.documentElement.lang).toBe('km');
    applySiteLanguage('en');
    expect(document.getElementById('x')?.textContent).toBe('Assessments');
    expect(document.getElementById('y')?.textContent).toBe('Start exploring');
    expect(document.documentElement.lang).toBe('en');
  });

  it('excludes the TOEFL bi-weekly, Kid and GEP/ISEC pages', () => {
    expect(LANG_EXCLUDED_PAGES.has('toefl-itp-planner')).toBe(true);
    expect(LANG_EXCLUDED_PAGES.has('kid-grades')).toBe(true);
    expect(LANG_EXCLUDED_PAGES.has('gep-isec')).toBe(true);
    // Their page titles must not enter the dictionary at all.
    const keys = Object.keys(SITE_KM_DICTIONARY);
    expect(keys.some((key) => key.startsWith('Kid '))).toBe(false);
    expect(keys.some((key) => key.startsWith('GEP &'))).toBe(false);
    expect(keys.some((key) => key.startsWith('TOEFL ITP'))).toBe(false);
  });

  it('controller keeps excluded pages in English even when Khmer is stored', () => {
    setStoredSiteLang('km');
    document.body.innerHTML = '<p id="z">Assessments</p>';
    const host = document.createElement('div');
    document.body.appendChild(host);
    render(<SiteLanguageController pageId="kid-grades" />, { container: host });
    expect(document.getElementById('z')?.textContent).toBe('Assessments');
  });

  it('controller applies Khmer on ordinary pages', () => {
    setStoredSiteLang('km');
    document.body.innerHTML = '<p id="w">Games</p>';
    const host = document.createElement('div');
    document.body.appendChild(host);
    render(<SiteLanguageController pageId={null} />, { container: host });
    expect(document.getElementById('w')?.textContent).toBe(SITE_KM_DICTIONARY['Games']);
  });

  it('toggle renders the archive-style label, flips storage, and hides when asked', () => {
    const { rerender } = render(<LanguageToggle />);
    const button = screen.getByRole('button', { name: /khmer/i });
    expect(button.textContent).toContain('EN + ខ្មែរ');
    fireEvent.click(button);
    expect(window.localStorage.getItem(SITE_LANG_STORAGE_KEY)).toBe('km');
    rerender(<LanguageToggle hidden />);
    expect(screen.queryByRole('button', { name: /khmer|english/i })).toBeNull();
  });
});
