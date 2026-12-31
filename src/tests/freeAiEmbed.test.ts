import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The site's chat AI is the Free.ai widget (@creativemindskh), but it is
// NOT loaded statically: FreeAiChatGate injects embed.js only for
// signed-in Pro accounts (5 questions/day/account). index.html must
// stay free of both the script and the #freeai-chat container (the
// container would force embed.js into inline mode, buried at the page
// foot; see FreeAiChatGate). The old Nova assistant must not return.
const root = resolve(process.cwd());
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');
const appTsx = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');

describe('Free.ai chat gate replaces the Nova assistant', () => {
  it('keeps index.html free of the widget script and container', () => {
    expect(indexHtml).not.toContain('free.ai/embed.js');
    expect(indexHtml).not.toContain('id="freeai-chat"');
  });

  it('mounts the auth-gated FreeAiChatGate and not the old Nova panel', () => {
    expect(appTsx).toContain('FreeAiChatGate');
    expect(appTsx).not.toContain('PageAssistant');
    expect(existsSync(resolve(root, 'src/components/FreeAiChatGate.tsx'))).toBe(true);
    expect(existsSync(resolve(root, 'src/components/PageAssistant.tsx'))).toBe(false);
    expect(existsSync(resolve(root, 'src/lib/pageAssistant.ts'))).toBe(false);
  });
});
