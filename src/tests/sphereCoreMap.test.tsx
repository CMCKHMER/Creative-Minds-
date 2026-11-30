import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SphereCoreMap } from '../components/SphereCoreMap';

describe('sphere environment core map', () => {
  const markup = renderToStaticMarkup(<SphereCoreMap onOpenSearch={vi.fn()} />);

  it('presents the requested AI → Teacher / CORE / Student → Content topology', () => {
    expect(markup).toContain('cmc-core-node--ai');
    expect(markup).toContain('cmc-core-node--teacher');
    expect(markup).toContain('cmc-core-node--core');
    expect(markup).toContain('cmc-core-node--student');
    expect(markup).toContain('cmc-core-node--content');
  });

  it('opens real site destinations from the pathway nodes', () => {
    expect(markup).toContain('href="#interactive-demo"');
    expect(markup).toContain('href="#teacher-tools"');
    expect(markup).toContain('href="#games"');
    expect(markup).toContain('href="#resources"');
    expect(markup).toContain('CMC network hub');
  });
});
