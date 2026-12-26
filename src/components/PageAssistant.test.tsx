// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const hoisted = vi.hoisted(() => ({ ask: vi.fn() }));

vi.mock('../lib/pageAssistant', () => ({
  OPEN_ASSISTANT_EVENT: 'cmc:open-assistant',
  ASSISTANT_DAILY_LIMIT: 20,
  ASSISTANT_MAX_MESSAGE_CHARS: 1200,
  remainingAssistantUses: () => 20,
  askAssistant: (...args: unknown[]) => hoisted.ask(...args),
  openAssistant: vi.fn(),
}));

import { PageAssistant } from './PageAssistant';

beforeEach(() => {
  hoisted.ask.mockReset();
  hoisted.ask.mockResolvedValue({ ok: true, text: 'Brain Lounge has your Grade 5 games.' });
});

afterEach(() => {
  cleanup();
});

describe('PageAssistant', () => {
  it('shows a floating orb and opens the chat panel from it', async () => {
    const user = userEvent.setup();
    render(<PageAssistant aiEntitled />);

    const orb = screen.getByRole('button', { name: /open nova/i });
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(orb);
    expect(await screen.findByRole('dialog', { name: /nova/i })).toBeTruthy();
    expect(screen.getByText(/I’m Nova, the Creative Minds assistant/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /find a game for grade 5/i })).toBeTruthy();
  });

  it('opens when the sphere Ask AI event fires', async () => {
    render(<PageAssistant aiEntitled />);
    fireEvent(window, new Event('cmc:open-assistant'));
    expect(await screen.findByRole('dialog', { name: /nova/i })).toBeTruthy();
  });

  it('sends a typed question and shows the reply', async () => {
    const user = userEvent.setup();
    render(<PageAssistant aiEntitled />);
    await user.click(screen.getByRole('button', { name: /open nova/i }));

    await user.type(screen.getByLabelText(/ask the ai assistant/i), 'Where are Grade 5 games?');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => expect(hoisted.ask).toHaveBeenCalledTimes(1));
    const sent = (hoisted.ask.mock.calls[0][0] ?? []) as Array<{ role: string; content: string }>;
    expect(sent[sent.length - 1]).toEqual({ role: 'user', content: 'Where are Grade 5 games?' });
    expect(await screen.findByText('Brain Lounge has your Grade 5 games.')).toBeTruthy();
  });

  it('names the exact fix when the direct backend is unavailable', async () => {
    hoisted.ask.mockResolvedValue({
      ok: false,
      reason: 'unavailable',
      backend: 'direct',
      status: 'not-enabled',
      detail: 'Gemini API 403: API key not valid',
    });
    const user = userEvent.setup();
    render(<PageAssistant aiEntitled />);
    await user.click(screen.getByRole('button', { name: /open nova/i }));
    await user.type(screen.getByLabelText(/ask the ai assistant/i), 'hello?');
    await user.click(screen.getByRole('button', { name: /send message/i }));
    expect(await screen.findByText(/Gemini API key isn.t working/)).toBeTruthy();
  });

  it('shows the Pro lock instead of the chat when the account is not entitled', async () => {
    const user = userEvent.setup();
    render(<PageAssistant aiEntitled={false} />);
    await user.click(screen.getByRole('button', { name: /open nova/i }));
    expect(await screen.findByText('Nova is a Pro feature')).toBeTruthy();
    expect(screen.getByText(/limited to the site owner/i)).toBeTruthy();
    expect(screen.queryByLabelText(/ask the ai assistant/i)).toBeNull();
    expect(hoisted.ask).not.toHaveBeenCalled();
  });
});
