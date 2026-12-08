// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const root = resolve(__dirname, '../..');
const runtime = readFileSync(resolve(root, 'public/subjects/heritage-explorer-ui.js'), 'utf8');

describe('reusable heritage explorer UI', () => {
  it('renders title, progressive history, facts, chapters and configured hotspots without requiring Three.js', () => {
    const page = new DOMParser().parseFromString('<!doctype html><html><head></head><body><div id="mount"></div></body></html>', 'text/html');
    const apiWindow: Record<string, unknown> = {};
    runInNewContext(runtime, { window: apiWindow, document: page });
    const selectChapter = vi.fn();
    const selectHotspot = vi.fn();
    const config = {
      category: 'Khmer History Archive',
      title: 'Wat Phnom',
      khmerTitle: 'វត្តភ្នំ',
      subtitle: 'The Birth of Phnom Penh',
      chapters: [
        { id: 'hill', shortLabel: 'The Hill', chapterBadge: 'Chapter 01 • The Hill', title: 'A Sacred Mound', khmer: 'ភ្នំ', paragraphs: ['Existing historical summary.', 'Existing deeper historical note.'], facts: [{ label: 'Elevation', value: 'About 27 meters' }], suggestNextId: 'temple' },
        { id: 'temple', shortLabel: 'The Temple', chapterBadge: 'Chapter 02 • The Temple', title: 'The Hilltop Sanctuary', paragraphs: ['Another supplied historical summary.'], facts: [] },
      ],
      hotspots: [{ id: 'sanctuary', chapterId: 'temple', label: 'Main Structure', cameraTargetId: 'sanctuary' }],
    };
    const explorer = (apiWindow.CMCHeritageExplorer as { mount: (root: Element | null, config: object, handlers?: object) => { destroy: () => void } }).mount(page.querySelector('#mount'), config, {
      onChapterSelect: selectChapter,
      onHotspotSelect: selectHotspot,
    });
    expect(page.querySelector('.hx-title__name')?.textContent).toBe('Wat Phnom');
    expect(page.querySelector('.hx-chapter-title')?.textContent).toBe('A Sacred Mound');
    expect(page.querySelector('.hx-expanded')?.hasAttribute('hidden')).toBe(true);
    expect(page.querySelectorAll('.hx-fact')).toHaveLength(1);
    expect(page.querySelectorAll('.hx-overview-item')).toHaveLength(2);

    page.querySelector<HTMLButtonElement>('.hx-fact')!.click();
    expect(page.querySelector('.hx-fact')?.getAttribute('aria-expanded')).toBe('true');
    page.querySelector<HTMLButtonElement>('.hx-navigator .hx-button:last-child')!.click();
    expect(selectChapter).toHaveBeenCalledWith('temple', expect.objectContaining({ id: 'temple' }));
    expect(page.querySelector('.hx-chapter-title')?.textContent).toBe('The Hilltop Sanctuary');
    expect(page.querySelector('.hx-expanded')?.hasAttribute('hidden')).toBe(true);

    page.querySelector<HTMLButtonElement>('.hx-hotspot-wrap .hx-button')!.click();
    page.querySelector<HTMLButtonElement>('.hx-hotspot-item')!.click();
    expect(selectHotspot).toHaveBeenCalledWith(config.hotspots[0]);
    page.querySelector<HTMLButtonElement>('.hx-immersive-toggle')!.click();
    expect(page.querySelector('.hx-system')?.classList.contains('is-immersive')).toBe(true);
    page.querySelector<HTMLButtonElement>('.hx-restore')!.click();
    expect(page.querySelector('.hx-system')?.classList.contains('is-immersive')).toBe(false);
    explorer.destroy();
    expect(page.querySelector('.hx-system')).toBeNull();
  });

  it('uses only configured populated sections and does not require camera targets', () => {
    const page = new DOMParser().parseFromString('<!doctype html><html><head></head><body><main id="mount"></main></body></html>', 'text/html');
    const apiWindow: Record<string, unknown> = {};
    runInNewContext(runtime, { window: apiWindow, document: page });
    (apiWindow.CMCHeritageExplorer as { mount: (root: Element | null, config: object, handlers?: object) => { destroy: () => void } }).mount(page.querySelector('#mount'), {
      title: 'Heritage Place', chapters: [{ id: 'one', title: 'Chapter', paragraphs: ['Supplied content.'], sections: [{ heading: 'Architecture', content: 'Supplied architectural description.' }, { heading: 'Sources', content: [] }] }],
    });
    page.querySelector<HTMLButtonElement>('.hx-panel__actions .hx-button')!.click();
    expect([...page.querySelectorAll('.hx-section h4')].map(node => node.textContent)).toEqual(['Overview', 'Architecture']);
  });
});
