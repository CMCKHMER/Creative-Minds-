// @vitest-environment jsdom
// The shiny gold-star Pro badge on the profile card: shown only to Pro
// accounts (site owner today — see src/lib/entitlements.ts).
import { cleanup, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { ProStarBadge } from '../components/ProStarBadge';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const css = readFileSync(join(root, 'src', 'components', 'pro-star-badge.css'), 'utf8');
const OWNER_UID = '5iLvnjzmV8QY7WFZhyTq6PIgcI63';

afterEach(cleanup);

describe('ProStarBadge', () => {
  it('shows the gold star + PRO pill to the owner account', () => {
    const { container } = render(<ProStarBadge uid={OWNER_UID} />);
    expect(screen.getByText('Pro')).toBeTruthy();
    expect(screen.getByRole('img', { name: /pro account/i })).toBeTruthy();
    expect(container.querySelector('.cmc-pro-star')).toBeTruthy();
    expect(container.querySelector('.cmc-pro-spark')).toBeTruthy();
  });

  it('shows for the admin session flag too', () => {
    render(<ProStarBadge isAdmin />);
    expect(screen.getByText('Pro')).toBeTruthy();
  });

  it('renders nothing for a student account or a signed-out visitor', () => {
    const student = render(<ProStarBadge uid="some-student-uid" />);
    expect(student.container.firstChild).toBeNull();
    student.unmount();
    const guest = render(<ProStarBadge />);
    expect(guest.container.firstChild).toBeNull();
  });

  it('is mounted on both Navbar profile cards and the customize preview', () => {
    const navbar = readFileSync(join(root, 'src', 'components', 'Navbar.tsx'), 'utf8');
    expect(navbar.match(/<ProStarBadge uid=\{session\.localId\}/g)).toHaveLength(2);
    const modal = readFileSync(join(root, 'src', 'components', 'ProfileCardModal.tsx'), 'utf8');
    expect(modal).toContain('<ProStarBadge uid={uid} />');
  });

  it('bling is CSS-only and respects reduced-motion', () => {
    expect(css).toContain('@keyframes cmc-pro-shine');
    expect(css).toContain('@keyframes cmc-pro-twinkle');
    expect(css).toContain('@keyframes cmc-pro-spark');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('#f6c453');
  });
});
