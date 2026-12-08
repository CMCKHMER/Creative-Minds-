import { getRegisteredVoicePage } from './registries';

export interface RegisteredRouteNavigationOptions {
  readonly getCurrentRoute: () => string;
  readonly openPage: (routeId: string) => void;
  readonly timeoutMs?: number;
}

/** Use the app's existing hash-change route mechanism; accept only registered voice pages. */
export function navigateToRegisteredVoicePage(
  targetId: string,
  signal: AbortSignal,
  options: RegisteredRouteNavigationOptions,
): Promise<boolean> {
  const destination = targetId === 'home' ? 'home' : getRegisteredVoicePage(targetId)?.id;
  if (!destination || signal.aborted) return Promise.resolve(false);
  if (options.getCurrentRoute() === destination) return Promise.resolve(true);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener('hashchange', confirm);
      signal.removeEventListener('abort', cancel);
      resolve(ok);
    };
    const confirm = () => {
      if (options.getCurrentRoute() === destination) finish(true);
    };
    const cancel = () => finish(false);
    const timer = window.setTimeout(() => finish(false), options.timeoutMs ?? 1500);
    window.addEventListener('hashchange', confirm);
    signal.addEventListener('abort', cancel, { once: true });
    if (signal.aborted) { cancel(); return; }
    options.openPage(destination);
    confirm();
  });
}
