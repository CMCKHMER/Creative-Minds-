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
    expect(kid12?.materials).toHaveLength(2);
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
