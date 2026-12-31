import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The site's chat AI is the Free.ai embed widget (@creativemindskh),
// loaded from index.html so it renders on every page of the main app.
// It replaced the built-in Nova assistant (PageAssistant orb + panel),
// which must not creep back.
const root = resolve(process.cwd());
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
const appTsx = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');

describe('Free.ai embed replaces the Nova assistant', () => {
  it('loads the embed widget with the school handle in floating-bubble mode', () => {
    expect(indexHtml).toContain('src="https://free.ai/embed.js"');
    expect(indexHtml).toContain('data-handle="@creativemindskh"');
    // No #freeai-chat container: embed.js renders a fixed bubble launcher
    // when the container is absent, but an inline panel buried at the page
    // foot when present — visitors could not find the chat that way.
    expect(indexHtml).not.toContain('id="freeai-chat"');
  });

  it('does not mount the old Nova PageAssistant', () => {
    expect(appTsx).not.toContain('PageAssistant');
    expect(existsSync(resolve(root, 'src/components/PageAssistant.tsx'))).toBe(false);
    expect(existsSync(resolve(root, 'src/lib/pageAssistant.ts'))).toBe(false);
  });
});
