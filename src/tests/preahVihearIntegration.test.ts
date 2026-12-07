// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { CORE_RECOMMENDATION_SCORE, findAnyCorePage, searchCore } from '../lib/coreSearch';
import { KHMER_SUBJECT_PAGES } from '../lib/sitePages';

const root = process.cwd();
const readPublic = (path: string) => readFileSync(resolve(root, 'public', path), 'utf8');

describe('Preah Vihear and Royal Palace heritage routes', () => {
  it('ships the Preah Vihear journey with local Three.js and archive navigation', () => {
    const html = readPublic('subjects/preah-vihear-3d.html');
    expect(existsSync(resolve(root, 'public/subjects/preah-vihear-3d.html'))).toBe(true);
    expect(html).toContain('<title>Preah Vihear — The Sacred Mountain Journey | Khmer History</title>');
    expect(html).toContain('<script src="../assets/vendor/three-r128.min.js"></script>');
    expect(html).toContain('<link rel="stylesheet" href="./preah-vihear-utilities.css" />');
    expect(html).not.toContain('cdn.tailwindcss.com');
    expect(html).not.toContain('cdnjs.cloudflare.com/ajax/libs/three.js');
    expect(html).toContain('Interactive 3D view of Preah Vihear Temple and sacred mountain axis');
    expect(html).toContain('The Sacred Mountain Journey');
    expect(html).toContain('id="webgl-fallback-note"');
    expect(html).toContain("if (webglReady) animate();");
    expect(existsSync(resolve(root, 'public/assets/vendor/three-r128.min.js'))).toBe(true);
    expect(existsSync(resolve(root, 'public/subjects/preah-vihear-utilities.css'))).toBe(true);

    const archive = readPublic('subjects/cambodia-history.html');
    expect(archive).toContain('data-heritage="preah-vihear"');
    expect(archive).toContain('href="./preah-vihear-3d.html"');
    expect(archive).toContain('Preah Vihear — The Sacred Mountain Journey');
  });

  it('registers both destinations in the sphere catalog and natural-language search', () => {
    expect(KHMER_SUBJECT_PAGES['preah-vihear-3d'].href).toContain('subjects/preah-vihear-3d.html');
    expect(KHMER_SUBJECT_PAGES['royal-palace'].href).toContain('subjects/royal-palace-3d.html');
    expect(KHMER_SUBJECT_PAGES['national-museum-3d'].href).toContain('subjects/national-museum-3d.html');
    expect(findAnyCorePage('preah-vihear-3d')?.title).toContain('Preah Vihear');
    expect(findAnyCorePage('royal-palace')?.title).toContain('Royal Palace');
    expect(findAnyCorePage('national-museum-3d')?.title).toContain('National Museum');
    expect(searchCore('Preah Vihear').some((hit) => hit.page.id === 'preah-vihear-3d' && hit.score === CORE_RECOMMENDATION_SCORE)).toBe(true);
    expect(searchCore('Royal Palace').some((hit) => hit.page.id === 'royal-palace' && hit.score === CORE_RECOMMENDATION_SCORE)).toBe(true);
    expect(searchCore('National Museum').some((hit) => hit.page.id === 'national-museum-3d' && hit.score === CORE_RECOMMENDATION_SCORE)).toBe(true);
    expect(searchCore('Cambodia 1975 genocide memory archive').some((hit) => hit.page.id === 'memory-archive-1975-1979' && hit.score === CORE_RECOMMENDATION_SCORE)).toBe(true);

    const archive = readPublic('subjects/cambodia-history.html');
    expect(archive).toContain('href="./phnom-penh-3d.html#royal-palace"');
  });

  it('ships the standalone Royal Palace exhibit with local runtime and archive links', () => {
    const html = readPublic('subjects/royal-palace-3d.html');
    expect(html).toContain('<title>The Royal Palace of Cambodia — 3D Heritage Experience</title>');
    expect(html).toContain('<script src="../assets/vendor/three-r128.min.js"></script>');
    expect(html).toContain('<link rel="stylesheet" href="./royal-palace-utilities.css" />');
    expect(html).not.toMatch(/btn-open-export|export-modal|btn-download-html|btn-copy-html|buildCleanStandaloneHTML|Standalone HTML Source|Copy Full Standalone/i);
    expect(html).toContain('#museum-label-card { position: fixed; z-index: 30; top: 7.25rem; left: clamp(.5rem, 2vw, 1.5rem); right: auto; width: min(30rem, calc(100vw - 1rem));');
    expect(html).toContain('#palace-primary-nav { display: grid; grid-template-columns: auto minmax(0, 1fr) auto;');
    expect(html).toContain('#viewpoint-scroll { flex: 1 1 auto; min-width: 0; overflow-x: auto;');
    expect(html).toContain('@media (max-width: 1100px)');
    expect(html).toContain('@media (max-width: 700px)');
    expect(html).toContain('@media (max-width: 420px)');
    expect(html).toContain('href="./cambodia-history.html#subject-content" class="museum-glass-subtle inline-flex');
    expect(html).toContain('id="btn-open-chapters"');
    expect(html).toContain('id="btn-open-a11y"');
    expect(html).toContain('id="current-location-label" aria-live="polite"');
    expect(html).toContain('id="viewpoint-scroll" aria-label="Royal Palace locations"');
    for (const id of ['palace-primary-nav', 'palace-back-link', 'viewpoint-pills', 'btn-open-chapters', 'btn-open-a11y']) {
      expect([...html.matchAll(new RegExp(`id="${id}"`, 'g'))]).toHaveLength(1);
    }
    expect(html).toContain('[0, 1, 2, 3, 5, 4, 6].forEach');
    expect(html).toContain("recordKey: 'silverPagoda'");
    expect(html).toContain("code: '05',\n          recordKey: 'silverPagoda'");
    expect(html).toContain("btn.setAttribute('aria-pressed', String(active))");
    expect(html).toContain("btn.addEventListener('click', () => goToViewpoint(idx))");
    expect(html).toContain("currentLocation.textContent = `${vp.code} ${vp.label[state.lang]}`");
    expect(html).toContain("document.getElementById('btn-open-chapters').addEventListener('click'");
    expect(html).toContain("chapterModal.classList.remove('hidden')");
    expect(html).toContain("document.getElementById('btn-open-a11y').addEventListener('click'");
    expect(html).toContain("a11yModal.classList.remove('hidden')");
    expect(html).toContain("setCameraDestination(vp.camPos, vp.lookAt, false)");
    expect(html).toContain("showMuseumRecord(customRecordKey || vp.recordKey, true)");
    expect(html).toContain('#research-drawer > div { width: min(100%, 36rem); }');
    expect(html).toContain('#chapter-modal > div { width: min(100%, 42rem); }');
    expect(html).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|placehold\.co/);
    expect(html).toContain('The Royal Palace of Cambodia');
    expect(existsSync(resolve(root, 'public/subjects/royal-palace-utilities.css'))).toBe(true);
    const archive = readPublic('subjects/cambodia-history.html');
    const timeline = readPublic('subjects/khmer-time-archive.html');
    expect(archive).toContain('href="./royal-palace-3d.html"');
    expect(timeline).toContain('href="./royal-palace-3d.html"');
    const palaceInline = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].at(-1)?.[1] ?? '';
    expect(() => new vm.Script(palaceInline, { filename: 'royal-palace-3d-inline.js' })).not.toThrow();

    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelectorAll('#palace-primary-nav #palace-back-link')).toHaveLength(1);
    expect(doc.querySelectorAll('#palace-primary-nav #viewpoint-pills')).toHaveLength(1);
    expect(doc.querySelector('#palace-nav-actions #btn-open-chapters')).not.toBeNull();
    expect(doc.querySelector('#palace-nav-actions #btn-open-a11y')).not.toBeNull();
    expect(doc.querySelector('#museum-label-card #btn-dig-deeper')).not.toBeNull();

    const renderPills = palaceInline.match(/function renderViewpointPills\(\) \{[\s\S]*?(?=\n      function goToViewpoint)/)?.[0];
    const goTo = palaceInline.match(/function goToViewpoint\(vpIndex, customRecordKey = null\) \{[\s\S]*?(?=\n      function buildHotspotsDOM)/)?.[0];
    expect(renderPills).toBeTruthy();
    expect(goTo).toBeTruthy();
    const locationButtons: Array<{ textContent: string; attrs: Record<string, string>; click: () => void; offsetWidth: number; getBoundingClientRect: () => { left: number } }> = [];
    let activeLabel = '';
    const viewpointWrap: any = {
      _html: '',
      set innerHTML(value: string) { this._html = value; if (value === '') locationButtons.length = 0; },
      get innerHTML() { return this._html; },
      appendChild(button: any) { locationButtons.push(button); },
      querySelector() { return locationButtons.find((button) => button.attrs['aria-pressed'] === 'true') ?? null; },
    };
    const scroller = { scrollLeft: 0, clientWidth: 360, getBoundingClientRect: () => ({ left: 0 }) };
    const palaceState = { currentVpIndex: 1, mode: 'explore', lang: 'en' };
    const viewpoints = [
      { code: '01', recordKey: 'victoryGate', camPos: {}, lookAt: {}, label: { en: 'Victory Gate' } },
      { code: '02', recordKey: 'courtyard', camPos: {}, lookAt: {}, label: { en: 'Grand Courtyard' } },
      { code: '03', recordKey: 'chanchhaya', camPos: {}, lookAt: {}, label: { en: 'Moonlight Pavilion' } },
      { code: '04', recordKey: 'throneHall', camPos: {}, lookAt: {}, label: { en: 'Throne Hall' } },
      { code: '06', recordKey: 'architecture', camPos: {}, lookAt: {}, label: { en: '59m Brahma Spire' } },
      { code: '05', recordKey: 'silverPagoda', camPos: {}, lookAt: {}, label: { en: 'Silver Pagoda' } },
      { code: '07', recordKey: 'stupas', camPos: {}, lookAt: {}, label: { en: 'Royal Stupas' } },
    ];
    const cameraTransitions: Array<{ position: object; target: object }> = [];
    const shownRecords: string[] = [];
    const vmContext: any = {
      VIEWPOINTS: viewpoints,
      state: palaceState,
      document: {
        createElement: () => {
          const button: any = { attrs: {}, offsetWidth: 120, setAttribute(key: string, value: string) { this.attrs[key] = value; }, addEventListener(_type: string, callback: () => void) { this.click = callback; }, getBoundingClientRect: () => ({ left: locationButtons.length * 120 }) };
          return button;
        },
        getElementById: (id: string) => id === 'viewpoint-pills' ? viewpointWrap : id === 'viewpoint-scroll' ? scroller : { set textContent(value: string) { activeLabel = value; } },
      },
      setCameraDestination: (position: object, target: object) => cameraTransitions.push({ position, target }),
      setArchitecturalHighlight: () => {},
      showMuseumRecord: (key: string) => shownRecords.push(key),
    };
    vm.runInNewContext(`${renderPills}\n${goTo}`, vmContext, { filename: 'royal-palace-navigation-test.js' });
    vmContext.renderViewpointPills();
    expect(locationButtons.map((button) => button.textContent)).toEqual([
      '01 Victory Gate', '02 Grand Courtyard', '03 Moonlight Pavilion', '04 Throne Hall', '05 Silver Pagoda', '06 59m Brahma Spire', '07 Royal Stupas',
    ]);
    expect(locationButtons[1].attrs['aria-pressed']).toBe('true');
    const mappedViewpointIndexes = [0, 1, 2, 3, 5, 4, 6];
    for (const [buttonIndex, viewpointIndex] of mappedViewpointIndexes.entries()) {
      locationButtons[buttonIndex].click();
      expect(palaceState.currentVpIndex).toBe(viewpointIndex);
      expect(locationButtons[buttonIndex].attrs['aria-pressed']).toBe('true');
      expect(locationButtons.filter((button) => button.attrs['aria-pressed'] === 'true')).toHaveLength(1);
      expect(activeLabel).toBe(locationButtons[buttonIndex].textContent);
    }
    expect(cameraTransitions).toHaveLength(7);
    expect(shownRecords).toEqual(['victoryGate', 'courtyard', 'chanchhaya', 'throneHall', 'silverPagoda', 'architecture', 'stupas']);

    const menuBindings = palaceInline.match(/\/\/ Chapters Directory Modal[\s\S]*?(?=\n        document\.getElementById\('btn-toggle-contrast'\))/)?.[0];
    expect(menuBindings).toBeTruthy();
    const menuElements: Record<string, any> = {};
    const classList = () => {
      const names = new Set(['hidden']);
      return { add: (name: string) => names.add(name), remove: (name: string) => names.delete(name), contains: (name: string) => names.has(name) };
    };
    for (const id of ['btn-open-chapters', 'btn-close-chapters', 'chapter-modal', 'btn-open-a11y', 'btn-close-a11y', 'a11y-modal']) {
      menuElements[id] = { classList: classList(), addEventListener(type: string, callback: () => void) { this[`on${type}`] = callback; } };
    }
    vm.runInNewContext(menuBindings!, { document: { getElementById: (id: string) => menuElements[id] } });
    menuElements['btn-open-chapters'].onclick();
    expect(menuElements['chapter-modal'].classList.contains('hidden')).toBe(false);
    menuElements['btn-close-chapters'].onclick();
    expect(menuElements['chapter-modal'].classList.contains('hidden')).toBe(true);
    menuElements['btn-open-a11y'].onclick();
    expect(menuElements['a11y-modal'].classList.contains('hidden')).toBe(false);
    menuElements['btn-close-a11y'].onclick();
    expect(menuElements['a11y-modal'].classList.contains('hidden')).toBe(true);

    const museum = readPublic('subjects/national-museum-3d.html');
    expect(museum).toContain('<title>National Museum of Cambodia — Living Digital Museum | Khmer History</title>');
    expect(museum).toContain('<script src="../assets/js/cmc-auth-gate.js"></script>');
    expect(museum).toContain('<script src="../assets/vendor/three-r128.min.js"></script>');
    expect(museum).toContain('<link rel="stylesheet" href="./national-museum-utilities.css" />');
    expect(museum).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com\/ajax\/libs\/three/);
    expect(museum).toContain('id="scene-fallback"');
    expect(museum).toContain('href="./cambodia-history.html#subject-content"');
    expect(museum).toContain('href="./khmer-time-archive.html#modern"');
    expect(museum).toContain('id="touch-step-fwd"');
    const museumInline = [...museum.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].at(-1)?.[1] ?? '';
    expect(() => new vm.Script(museumInline, { filename: 'national-museum-3d-inline.js' })).not.toThrow();
    expect(existsSync(resolve(root, 'public/subjects/national-museum-utilities.css'))).toBe(true);
    expect(archive).toContain('data-heritage="national-museum"');
    expect(archive).toContain('href="./national-museum-3d.html"');
    expect(timeline).toContain('href="./national-museum-3d.html"');
  });

  it('preserves public-page access without adding a sign-in gate', () => {
    const html = readPublic('subjects/preah-vihear-3d.html');
    expect(html).not.toMatch(/CMC_GATE\.guard\s*\(/);
    expect(html).toContain('UNESCO World Heritage');
  });
});
