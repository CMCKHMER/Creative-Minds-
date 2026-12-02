// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';
import { homeworkRefFromHref } from '../lib/kidHomework';

const html = readFileSync('public/rfc3/unit16hw.html', 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');

describe('Unit 16 · Domestication', () => {
  it.each([['a', 1, 30], ['b', 2, 20], ['c', 3, 11]] as const)('wires homework %s to its own share control and score sheet', (mode, number, total) => {
    const entry = KID_GRADE_RESOURCES.find((grade) => grade.grade === 11)?.materials.find((item) => item.id === `kid-11-homework-u16-hw${number}`);
    expect(entry?.hideUntilShared).toBe(true);
    expect(entry?.href).toBe(`./rfc3/unit16hw.html#hw-${mode}`);
    expect(homeworkRefFromHref(entry!.href)).toEqual({ slug: 'unit16hw.html', number });
    expect(html).toContain(`{ mode: '${mode}', doc: '${entry?.shareDoc}' }`);
    const panel = page.querySelector(`#hw-${mode}`)!;
    expect(panel.querySelectorAll('.g-item, .order-task li, .sort-card, .write-task')).toHaveLength(total);
    expect(panel.querySelector('.brief')?.textContent).toContain(`${total} points`);
    expect(panel.querySelector('.passage')?.textContent).toContain('over 10,000 years ago');
  });

  it('gives the eight unit words the reference meanings in order', () => {
    const vocabulary = [...page.querySelectorAll('#hw-a .g-item')].slice(0, 8);
    expect(vocabulary.map((item) => item.querySelector('.hl')?.textContent)).toEqual(['seed', 'wheat', 'crop', 'decoration', 'fur', 'pet', 'companion', 'forest']);
    expect(vocabulary.map((item) => item.getAttribute('data-answer')).join('')).toBe('hfdgebac');
    for (const item of page.querySelectorAll('.field-row')) {
      expect(item.querySelector('label')?.htmlFor).toBe(item.querySelector('select, input')?.id);
    }
  });

  it('uses a field-journal cover without replacing the worksheet or print structure', () => {
    expect(page.querySelector('link[href="./assets/unit16-field-study.css"]')).not.toBeNull();
    expect(page.querySelectorAll('.assignment .hero .field-cover h1')).toHaveLength(3);
    expect(page.querySelectorAll('.assignment .hero .meta input')).toHaveLength(6);
    expect(page.querySelectorAll('.assignment .toolbar [data-action="check"]')).toHaveLength(3);
    expect(page.querySelector('#cmcPrintSimpleJs')).not.toBeNull();
  });

});
