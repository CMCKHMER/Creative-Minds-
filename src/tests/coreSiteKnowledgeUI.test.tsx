// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CommandPalette } from '../components/CommandPalette';
import { FAQS } from '../data/landingData';

afterEach(cleanup);
describe('Core site answers', () => {
  it('shows the actual site FAQ answer with its source when the question matches', () => {
    render(<CommandPalette open onClose={vi.fn()} onOpenPage={vi.fn()} />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Ask the CMC AI Core' }), { target: { value: FAQS[0].question } });
    expect(screen.getByText(FAQS[0].answer)).toBeTruthy();
    expect(screen.getByText('Source: CMC Questions & answers')).toBeTruthy();
  });
});
