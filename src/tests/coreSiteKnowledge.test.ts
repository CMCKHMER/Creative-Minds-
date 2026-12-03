import { describe, expect, it } from 'vitest';
import { FAQS } from '../data/landingData';
import { createCoreMemory } from '../lib/coreMemory';
import { readUniverseMemory } from '../lib/coreMemoryCatalog';
import { findCoreSiteMatch, matchCoreFaq } from '../lib/coreSiteKnowledge';
import { coreSpokenReply } from '../lib/coreSpokenReply';
import type { DecisionContext } from '../lib/coreDecision';

const memory = createCoreMemory({ read: () => null, write: () => {}, now: () => 0 });
memory.setScope('firebase:test');
const context = (account: boolean): DecisionContext => ({ catalog: readUniverseMemory(), memory: memory.getSnapshot(), location: 'home', access: { account }, survey: null });

describe('grounded Core knowledge', () => {
  it('returns actual FAQ answers only for strong, unambiguous question matches', () => {
    const faq = FAQS[0];
    expect(matchCoreFaq(faq.question)).toEqual(faq);
    expect(matchCoreFaq('what about the school')).toBeUndefined();
    expect(coreSpokenReply(faq.question, false, context(true))).toBe('I found an answer in the site’s FAQ. You can read it below.');
  });
  it('uses the real content index for voice and honors access checks', () => {
    const available = findCoreSiteMatch('Affix Architect', context(true), false);
    expect(available.content).toMatchObject({ id: 'game:affix-architect', title: 'Affix Architect', route: 'games' });
    expect(coreSpokenReply('Affix Architect', false, context(true))).toContain('Affix Architect');
    const locked = findCoreSiteMatch('Affix Architect', context(false), false);
    expect(locked.content).toBeUndefined(); expect(locked.blocked).toBe(true);
    expect(coreSpokenReply('Affix Architect', false, context(false))).toContain('cannot confirm');
  });
  it('does not fabricate knowledge or expose admin results', () => {
    expect(coreSpokenReply('zzzzunknown', false, context(true))).toContain('could not find');
    expect(coreSpokenReply('Users & teachers', false, context(true))).not.toContain('Users & teachers');
  });
});
