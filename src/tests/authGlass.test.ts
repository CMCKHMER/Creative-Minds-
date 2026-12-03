import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/components/auth-glass.css', 'utf8');
const member = readFileSync('src/components/TeacherPassModal.tsx', 'utf8');
const student = readFileSync('src/components/StudentAuthModal.tsx', 'utf8');

describe('authentication glass surface', () => {
  it('applies the same scoped surface to both sign-in dialogs without changing dialog semantics', () => {
    for (const modal of [member, student]) {
      expect(modal).toContain("import './auth-glass.css'");
      expect(modal).toContain('cmc-auth-overlay');
      expect(modal).toContain('cmc-auth-glass');
      expect(modal).toContain('role="dialog"');
      expect(modal).toContain('aria-modal="true"');
    }
  });
  it('provides opaque fallback, frosted glass, contrast, focus and reduced motion', () => {
    expect(css).toContain('background: #14263b');
    expect(css).toContain('background: #f1f8fc');
    expect(css).toContain('backdrop-filter: blur(24px)');
    expect(css).toContain('html.light .cmc-auth-glass');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('pointer-events: none');
  });
});
