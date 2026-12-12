// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ClassTimer } from '../components/ClassTimer';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('teacher class timer', () => {
  it('is mounted in the Teacher Tools workspace', () => {
    const teacherTools = readFileSync('src/components/TeacherTools.tsx', 'utf8');
    expect(teacherTools).toContain("import { ClassTimer } from './ClassTimer'");
    expect(teacherTools).toContain('<ClassTimer />');
  });

  it('offers presets and applies a custom minute/second limit', () => {
    render(<ClassTimer />);
    expect(screen.getByText('05:00')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '1 min' }));
    expect(screen.getByText('01:00')).toBeTruthy();
    expect(screen.getByRole('button', { name: '1 min' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.change(screen.getByRole('spinbutton', { name: 'Minutes' }), { target: { value: '0' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Seconds' }), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('00:05')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuemax')).toBe('5');
  });

  it('counts down against wall time, pauses, resumes and signals completion', () => {
    vi.useFakeTimers();
    render(<ClassTimer />);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Minutes' }), { target: { value: '0' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Seconds' }), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    act(() => { vi.advanceTimersByTime(2200); });
    expect(screen.getByText('00:03')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('status').textContent).toContain('Paused');
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByText('00:03')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    act(() => { vi.advanceTimersByTime(3000); });
    expect(screen.getByText('00:00')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('Time’s up');
  });

  it('resets to the selected time limit', () => {
    render(<ClassTimer />);
    fireEvent.click(screen.getByRole('button', { name: '10 min' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Ready');
  });
});
