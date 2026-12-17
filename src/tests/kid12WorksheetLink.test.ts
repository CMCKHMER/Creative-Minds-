import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';

const ROOT = resolve(__dirname, '../..');
const DRIVE_FOLDER = 'https://drive.google.com/drive/folders/1p2-06oELUIEqi_cUkb3uJmDrO9zUkZsr?usp=sharing';

describe('Kid 12 worksheet card', () => {
  it('shows the shared Drive folder as the Kid 12 worksheet resource', () => {
    const kid12 = KID_GRADE_RESOURCES.find(({ grade }) => grade === 12);
    expect(kid12?.status).toBe('available');
    expect(kid12?.materials).toHaveLength(6);
    expect(kid12?.materials[0]).toMatchObject({
      title: 'Kid 12 Worksheet',
      kind: 'Worksheet folder',
      href: DRIVE_FOLDER,
    });
    expect(kid12?.materials[1]).toMatchObject({
      title: 'Kid 12 Speaking Test',
      kind: 'Worksheet folder',
      href: 'https://drive.google.com/drive/folders/14fWnF73JIm3XzI-RUE9dhefIoxhOURbY?usp=drive_link',
    });
    expect(kid12?.materials.slice(2).map(({ id, kind, href }) => ({ id, kind, href }))).toEqual([
      {
        id: 'kid-12-extended-writing-1',
        kind: 'Extended Writing',
        href: 'https://docs.google.com/document/d/1Syihp-CWzaPByoHQg2fboqhRE54aoSjFPsC-PocH_xM/edit',
      },
      {
        id: 'kid-12-extended-writing-2',
        kind: 'Extended Writing',
        href: 'https://docs.google.com/document/d/1Eq59B_qTJVcGhiyWSNwgOnvExF79lk_4c_F7Ltn7rRY/edit',
      },
      {
        id: 'kid-12-extended-writing-3',
        kind: 'Extended Writing',
        href: 'https://docs.google.com/document/d/1QbeOxOJb3Ipw9ayrwBCSlEVc-ynW-02Sfa_cAWf0R6s/edit',
      },
      {
        id: 'kid-12-extended-writing-4',
        kind: 'Extended Writing',
        href: 'https://docs.google.com/document/d/150FyTr-JVsF6IPwjxFqXnXxw9TSriHA3UR0wreQBfe0/edit',
      },
    ]);
  });

  it('opens external worksheet resources directly in a safe new tab', () => {
    const hub = readFileSync(resolve(ROOT, 'src/components/KidGradeHub.tsx'), 'utf8');
    expect(hub).toContain("const isExternalResource = /^https:\\/\\//i.test(material.href)");
    expect(hub).toContain("target={isExternalResource ? '_blank' : undefined}");
    expect(hub).toContain("rel={isExternalResource ? 'noopener noreferrer' : undefined}");
  });

  it('uses the supplied school mark in the navbar and shows the requested footer details', () => {
    const navbar = readFileSync(resolve(ROOT, 'src/components/Navbar.tsx'), 'utf8');
    const footer = readFileSync(resolve(ROOT, 'src/components/Footer.tsx'), 'utf8');
    expect(navbar).toContain('./images/aii-language-center-logo.jpg');
    expect(footer).toContain('Teacher Ry Mam | Time: 9:30 -10:30 AM | 3:30 - 4:30 PM | RFC3 | LISTENING 6 | ROOM: 214');
  });
});
