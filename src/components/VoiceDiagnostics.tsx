import { useEffect, useState } from 'react';
import { resolveRoute } from '../lib/sitePages';
import { getRegisteredVoicePage } from '../lib/voiceCore/registries';
import type { VoiceState } from '../lib/voiceCore/types';

type MicrophonePermission = 'GRANTED' | 'DENIED' | 'PROMPT' | 'UNKNOWN';
type RecognitionDiagnosticState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ERROR';
type SpeechDiagnosticState = 'IDLE' | 'SPEAKING' | 'PAUSED';

interface VoiceDiagnosticsProps {
  readonly recognitionAvailable: boolean;
  readonly recognitionState: VoiceState;
  readonly voiceMode: string;
  readonly lastFinalTranscript: string;
  readonly resolvedIntent: string;
  readonly resolvedDestination: string;
  readonly lastActionId: string;
  readonly lastActionAcknowledgement: string;
  readonly lastRecognitionError: string;
}

function recognitionStateLabel(state: VoiceState): RecognitionDiagnosticState {
  if (state === 'LISTENING') return 'LISTENING';
  if (state === 'ERROR') return 'ERROR';
  if (state === 'IDLE') return 'IDLE';
  return 'PROCESSING';
}

function speechSynthesisAvailable(): boolean {
  return typeof window !== 'undefined'
    && 'speechSynthesis' in window
    && typeof window.SpeechSynthesisUtterance === 'function';
}

function readSpeechState(): SpeechDiagnosticState {
  try {
    const synthesis = window.speechSynthesis;
    if (synthesis.paused) return 'PAUSED';
    if (synthesis.speaking) return 'SPEAKING';
  } catch { /* Browser API may be present but unavailable to the current context. */ }
  return 'IDLE';
}

function permissionLabel(state: PermissionState): MicrophonePermission {
  if (state === 'granted') return 'GRANTED';
  if (state === 'denied') return 'DENIED';
  if (state === 'prompt') return 'PROMPT';
  return 'UNKNOWN';
}

export function VoiceDiagnostics(props: VoiceDiagnosticsProps) {
  const [permission, setPermission] = useState<MicrophonePermission>('UNKNOWN');
  const synthesisAvailable = speechSynthesisAvailable();
  const [speechState, setSpeechState] = useState<SpeechDiagnosticState>(() => typeof window === 'undefined' ? 'IDLE' : readSpeechState());
  const [route, setRoute] = useState(() => typeof window === 'undefined' ? 'home' : resolveRoute(window.location.hash));

  useEffect(() => {
    const syncSpeechState = () => setSpeechState(readSpeechState());
    const interval = window.setInterval(syncSpeechState, 300);
    const syncRoute = () => setRoute(resolveRoute(window.location.hash));
    window.addEventListener('hashchange', syncRoute);

    let permissionStatus: PermissionStatus | null = null;
    let disposed = false;
    const updatePermission = () => {
      if (permissionStatus) setPermission(permissionLabel(permissionStatus.state));
    };
    if (navigator.permissions?.query) {
      void navigator.permissions.query({ name: 'microphone' as PermissionName })
        .then((status) => {
          if (disposed) return;
          permissionStatus = status;
          updatePermission();
          status.addEventListener('change', updatePermission);
        })
        .catch(() => setPermission('UNKNOWN'));
    }
    return () => {
      disposed = true;
      window.clearInterval(interval);
      window.removeEventListener('hashchange', syncRoute);
      permissionStatus?.removeEventListener('change', updatePermission);
    };
  }, []);

  const registeredPage = getRegisteredVoicePage(route);
  const rows: ReadonlyArray<readonly [string, string]> = [
    ['Recognition API', props.recognitionAvailable ? 'AVAILABLE' : 'UNAVAILABLE'],
    ['Speech Synthesis', synthesisAvailable ? 'AVAILABLE' : 'UNAVAILABLE'],
    ['Microphone Permission', permission],
    ['Recognition State', recognitionStateLabel(props.recognitionState)],
    ['Speech State', speechState],
    ['Current Voice Mode', props.voiceMode],
    ['Current Registered Page', registeredPage?.title ?? (route === 'home' ? 'Home' : 'Not in voice page registry')],
    ['Current Route', route],
    ['Last Final Transcript', props.lastFinalTranscript],
    ['Resolved Intent', props.resolvedIntent],
    ['Resolved Destination', props.resolvedDestination],
    ['Last Action ID', props.lastActionId],
    ['Last Action Acknowledgement', props.lastActionAcknowledgement],
    ['Last Recognition Error', props.lastRecognitionError || '—'],
  ];

  return (
    <details className="cmc-voice-diagnostics">
      <summary>Voice diagnostics (development only)</summary>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
      <p className="cmc-voice-diagnostics__note">
        Browser permission status is advisory; some browsers do not expose microphone permission through the Permissions API.
      </p>
    </details>
  );
}
