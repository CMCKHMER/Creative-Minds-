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
    expect(html).toContain('#museum-label-card { width: min(24rem, calc(100vw - 1.5rem)); }');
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
