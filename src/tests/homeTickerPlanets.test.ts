import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ticker = readFileSync('src/components/TickerBanner.tsx', 'utf8');
const tickerCss = readFileSync('src/components/universe-activity.css', 'utf8');
const planets = readFileSync('src/components/core-living-motion.css', 'utf8');
const sphere = readFileSync('public/hologram-navigation.html', 'utf8');

describe('home ticker, voice and planetary shortcuts', () => {
  it('moves each dispatch and advances after it scrolls, while retaining controls and accessible names', () => {
    expect(tickerCss).toContain('@keyframes cmc-feed-scroll');
    expect(tickerCss).toContain('animation-play-state:paused');
    expect(tickerCss).toContain('prefers-reduced-motion:reduce');
    expect(tickerCss).toContain('.cmc-universe-feed__signal:focus-visible');
    expect(ticker).toContain("event.animationName === 'cmc-feed-scroll'");
    expect(ticker).toContain('paused || hovered || focused || expanded || reduce');
    expect(ticker).toContain('aria-label={`${current.source}: ${current.title}`}');
    expect(ticker).toContain('aria-label="Next activity"');
  });
  it('starts the voice disclosure closed without changing saved voice preferences', () => {
    expect(sphere).toContain('setVoicePanelExpanded(false);');
    expect(sphere).toContain("voiceDisclosure.textContent = expanded ? 'Hide window' : 'Show voice'");
    expect(sphere).toContain("event.data?.type === 'cmc-core-voice-preference'");
  });
  it('adds restrained floating sphere materials for both themes and respects reduced motion', () => {
    expect(planets).toContain('@keyframes cmc-planet-drift');
    expect(planets).toContain('translate:0 -3px');
    expect(planets).toContain('html.light .cmc-app');
    expect(planets).toContain('animation-play-state:paused');
    expect(planets).toContain('translate:none!important');
  });
});
