// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { VoiceDiagnostics } from '../components/VoiceDiagnostics';

afterEach(() => { cleanup(); window.location.hash = ''; });

describe('development-only Voice Diagnostics panel', () => {
  it('shows the requested API, state, route, and last-turn fields', async () => {
    window.location.hash = '#pricing';
    render(<VoiceDiagnostics
      recognitionAvailable
      recognitionState="ACTING"
      voiceMode="GUIDED"
      lastFinalTranscript="open pricing"
      resolvedIntent="NAVIGATE (navigate-page)"
      resolvedDestination="pricing"
      lastActionId="NAVIGATE_PAGE"
      lastActionAcknowledgement="SUCCESS — Pricing is open."
      lastRecognitionError=""
    />);
    expect(screen.getByText('Recognition API')).toBeTruthy();
    expect(screen.getByText('AVAILABLE')).toBeTruthy();
    expect(screen.getByText('PROCESSING')).toBeTruthy();
    expect(screen.getByText('GUIDED')).toBeTruthy();
    expect(screen.getByText('Pricing')).toBeTruthy();
    expect(screen.getAllByText('pricing')).toHaveLength(2);
    expect(screen.getByText('open pricing')).toBeTruthy();
    expect(screen.getByText('NAVIGATE_PAGE')).toBeTruthy();
    expect(screen.getByText('SUCCESS — Pricing is open.')).toBeTruthy();
    expect(screen.getByText('Microphone Permission')).toBeTruthy();
    expect(await screen.findByText(/Browser permission status is advisory/)).toBeTruthy();
  });

  it('uses only the constrained recognition-state labels and exposes unknown permission honestly', () => {
    render(<VoiceDiagnostics
      recognitionAvailable={false}
      recognitionState="ERROR"
      voiceMode="SILENT"
      lastFinalTranscript="—"
      resolvedIntent="—"
      resolvedDestination="—"
      lastActionId="—"
      lastActionAcknowledgement="—"
      lastRecognitionError="not-allowed"
    />);
    expect(screen.getAllByText('UNAVAILABLE')).toHaveLength(2);
    expect(screen.getByText('ERROR')).toBeTruthy();
    expect(screen.getByText('SILENT')).toBeTruthy();
    expect(screen.getByText('not-allowed')).toBeTruthy();
  });
});
