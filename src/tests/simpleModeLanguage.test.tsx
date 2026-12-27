// @vitest-environment jsdom
// Simple Mode Khmer option: the shared EN + ខ្មែរ toggle lives in the
// Simple Mode topbar, and the shell chrome follows the stored language
// (including dynamic strings via anchored patterns), while the excluded
// Kid / GEP-ISEC destination labels stay verbatim.

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { ProgressProvider } from '../hooks/useProgress';
import { StudentModeProvider } from '../student-mode/StudentModeContext';
import { StudentModeShell } from '../student-mode/StudentModeShell';
import { writeModePreference } from '../student-mode/studentMode';
import {
  applySiteLanguage,
  SITE_KM_DICTIONARY,
  SITE_LANG_STORAGE_KEY,
} from '../lib/siteLanguage';
import { SiteLanguageController } from '../components/SiteLanguageController';

const STUDENT_SESSION: Record<string, string> = {
  'cmc-student-token': 'test-token',
  'cmc-student-uid': 'uid-student',
  'cmc-student-email': 'student@gmail.com',
  'cmc-student-name': 'Sok Dara',
  'cmc-student-verified': '1',
  'cmc-account-type': 'student',
};

function seedStudent() {
  for (const [key, value] of Object.entries(STUDENT_SESSION)) localStorage.setItem(key, value);
  writeModePreference('student');
}

function mountShellWithLanguage(pageId: string) {
  return render(
    <ProgressProvider>
      <StudentModeProvider>
        <SiteLanguageController pageId={pageId} />
        <StudentModeShell
          route="home"
          renderRoute={vi.fn(() => <div>activity-stub</div>)}
          openPage={vi.fn()}
        />
      </StudentModeProvider>
    </ProgressProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  document.documentElement.lang = 'en';
  seedStudent();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.body.innerHTML = '';
  document.body.classList.remove('cmc-lang-km');
  document.documentElement.lang = 'en';
});

describe('Simple Mode Khmer option', () => {
  it('renders the dashboard in Khmer when Khmer is stored, with excluded labels verbatim', async () => {
    localStorage.setItem(SITE_LANG_STORAGE_KEY, 'km');
    const { container } = mountShellWithLanguage('home');
    // Session/progress restore re-renders after mount; the language
    // observer re-applies within ~150ms — wait for the restored chrome.
    await waitFor(() => {
      expect(container.textContent ?? '').toContain('សូមស្វាគមន៍ត្រឡប់មកវិញ, Sok');
    });
    const text = container.textContent ?? '';
    expect(text).toContain('ម៉ឺនុយសិក្សា'); // Learning menu
    expect(text).not.toContain('Learning menu');
    expect(text).toContain('សូមស្វាគមន៍ត្រឡប់មកវិញ, Sok'); // Welcome back, {name}
    expect(text).toContain('បន្តការរៀន'); // Continue learning
    expect(text).toContain('ចាប់ផ្តើមដំណើរសិក្សារបស់អ្នក'); // Start your learning journey
    expect(text).toContain('សន្លឹកកិច្ចការ និងកិច្ចការផ្ទះតាមថ្នាក់'); // starter hint
    expect(text).toContain('— វឌ្ឍនភាពរបស់អ្នកត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិ។'); // — your progress saves automatically.
    expect(text).toContain('ទម្រង់ស្តង់ដារ'); // Standard Mode
    expect(text).toContain('1 ថ្ងៃជាប់គ្នា'); // 1-day streak (welcome chip)
    expect(text).toContain('សកម្មភាពដែលបានបញ្ចប់'); // activities completed (stat)
    expect(text).toContain('· កម្រិតបន្ទាប់នៅ 60 XP'); // · next level at 60 XP
    expect(text).toContain('សិទ្ធិសិស្ស'); // Student access (access card after restore)
    // Excluded sections keep their English labels inside Simple Mode too.
    expect(text).toContain('Kid Program · Grades 5–12');
    expect(text).toContain('GEP & ISEC');
    expect(document.documentElement.lang).toBe('km');
    // The topbar toggle shows the active language.
    expect(container.querySelector('.cmc-student-topbar-lang')?.textContent).toContain('ខ្មែរ');
  });

  it('switches back to English from the Simple Mode toggle', () => {
    localStorage.setItem(SITE_LANG_STORAGE_KEY, 'km');
    const { container } = mountShellWithLanguage('home');
    expect(container.querySelector('.cmc-student-topbar-lang button')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Switch language to English' }));
    expect(localStorage.getItem(SITE_LANG_STORAGE_KEY)).toBe('en');
    const text = container.textContent ?? '';
    expect(text).toContain('Learning menu');
    expect(text).not.toContain('ម៉ឺនុយសិក្សា');
    expect(document.documentElement.lang).toBe('en');
  });

  it('stays in English on an excluded page even when Khmer is stored', () => {
    localStorage.setItem(SITE_LANG_STORAGE_KEY, 'km');
    const { container } = mountShellWithLanguage('kid-grades');
    const text = container.textContent ?? '';
    expect(text).toContain('Learning menu');
    expect(text).not.toContain('ម៉ឺនុយសិក្សា');
  });

  it('mounts the language controller in the student and standalone app branches', () => {
    // Regression: v189 put the toggle in Simple Mode but App only mounted
    // SiteLanguageController in the standard branch — the toggle showed the
    // stored choice yet the dictionary pass never ran over the shell.
    const appSrc = readFileSync('src/App.tsx', 'utf8');
    expect(appSrc.match(/<SiteLanguageController/g)).toHaveLength(3);
    const studentBranch = appSrc.slice(
      appSrc.indexOf('if (studentMode?.active)'),
      appSrc.indexOf("if (route === 'games')"),
    );
    expect(studentBranch).toContain('<SiteLanguageController');
    const frameStart = appSrc.indexOf('const standaloneFrame');
    const frame = appSrc.slice(frameStart, appSrc.indexOf('if (studentMode?.active)', frameStart));
    expect(frame).toContain('<SiteLanguageController');
  });

  it('hides the topbar toggle while an excluded page is embedded', () => {
    const source = readFileSync('src/student-mode/StudentModeShell.tsx', 'utf8');
    expect(source).toContain("import { LanguageToggle } from '../components/LanguageToggle'");
    expect(source).toContain('LANG_EXCLUDED_PAGES.has(openRouteId)');
  });
});

describe('dynamic Simple Mode strings (anchored patterns)', () => {
  it('translates interpolated chrome and restores the English', () => {
    document.body.innerHTML = [
      '<h1 id="a">Welcome back, Sok</h1>',
      '<h1 id="b">Welcome back</h1>',
      '<span id="c">3-day streak</span>',
      '<p id="d">In progress — pick up where you left off</p>',
      '<p id="e"> · Last opened 2 h ago</p>',
      '<small id="f">Recently opened</small><small id="g"> · yesterday</small>',
      '<small id="h"> · 45 min ago</small>',
      '<div id="i" aria-label="Level 3 progress"></div>',
      '<article id="j" aria-label="Continue learning: TOEFL Mini Test"></article>',
      '<button id="k" title="My Lessons — your teacher has turned this off for now">x</button>',
      '<button id="l" aria-label="Science Laboratory available to students"></button>',
      '<section id="m" aria-label="Tests &amp; Practice destinations"></section>',
    ].join('');
    applySiteLanguage('km');
    const byId = (id: string) => document.getElementById(id);
    expect(byId('a')?.textContent).toBe('សូមស្វាគមន៍ត្រឡប់មកវិញ, Sok');
    expect(byId('b')?.textContent).toBe('សូមស្វាគមន៍ត្រឡប់មកវិញ');
    expect(byId('c')?.textContent).toBe('3 ថ្ងៃជាប់គ្នា');
    expect(byId('d')?.textContent).toBe('កំពុងរៀន — បន្តពីកន្លែងដែលបានឈប់');
    expect(byId('e')?.textContent).toBe(' · បានបើកចុងក្រោយ 2 ម៉ោងមុន');
    expect(byId('f')?.textContent).toBe('បានបើកថ្មីៗនេះ');
    expect(byId('g')?.textContent).toBe(' · ម្សិលមិញ');
    expect(byId('h')?.textContent).toBe(' · 45 នាទីមុន');
    expect(byId('i')?.getAttribute('aria-label')).toBe('កម្រិត 3 វឌ្ឍនភាព');
    expect(byId('j')?.getAttribute('aria-label')).toBe('បន្តការរៀន៖ TOEFL Mini Test');
    expect(byId('k')?.getAttribute('title')).toBe('មេរៀនរបស់ខ្ញុំ — គ្រូរបស់អ្នកបានបិទវាជាបណ្ដោះអាសន្ន');
    expect(byId('l')?.getAttribute('aria-label')).toBe('មន្ទីរពិសោធន៍វិទ្យាសាស្ត្រ មានសម្រាប់សិស្ស');
    expect(byId('m')?.getAttribute('aria-label')).toBe('ការធ្វើតេស្ត និងការអនុវត្ត គោលដៅ');
    applySiteLanguage('en');
    expect(byId('a')?.textContent).toBe('Welcome back, Sok');
    expect(byId('e')?.textContent).toBe(' · Last opened 2 h ago');
    expect(byId('i')?.getAttribute('aria-label')).toBe('Level 3 progress');
  });

  it('leaves unrelated strings untouched', () => {
    document.body.innerHTML =
      '<button id="a" aria-label="Open Quick Navigation Menu">x</button>' +
      '<span id="b"> · 12 explorers online</span>' +
      '<span id="c">Welcome to the jungle</span>';
    applySiteLanguage('km');
    expect(document.getElementById('a')?.getAttribute('aria-label')).toBe('Open Quick Navigation Menu');
    expect(document.getElementById('b')?.textContent).toBe(' · 12 explorers online');
    expect(document.getElementById('c')?.textContent).toBe('Welcome to the jungle');
  });

  it('keeps excluded program names out of the dictionary', () => {
    expect(SITE_KM_DICTIONARY['Kid Program · Grades 5–12']).toBeUndefined();
    expect(SITE_KM_DICTIONARY['GEP & ISEC']).toBeUndefined();
  });
});
