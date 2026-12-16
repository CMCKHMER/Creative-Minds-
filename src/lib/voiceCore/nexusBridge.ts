export interface NexusModuleDestination {
  readonly title: string;
  readonly route: string;
}

/** Data is mirrored from the live iframe registry; it is never accepted as a URL. */
export interface NexusDestination {
  readonly id: string;
  readonly name: string;
  readonly route: string;
  readonly tag: string;
  readonly description: string;
  readonly aliases: readonly string[];
  readonly modules: readonly NexusModuleDestination[];
}

export type NexusAction = 'preview' | 'highlight' | 'navigate' | 'reset';

export interface NexusContextState {
  readonly destinationId: string | null;
  readonly cardOpen: boolean;
}

export interface NexusActionRequest {
  readonly action: NexusAction;
  readonly destinationId?: string;
  readonly route?: string;
}

export type NexusActionHandler = (request: NexusActionRequest, signal?: AbortSignal) => Promise<boolean>;

const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const cleanLabel = (value: unknown, max = 180): string | null =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max ? value.trim() : null;

/** Validate same-origin iframe data before it enters the assistant's allowlist. */
export function parseNexusDestinations(value: unknown): readonly NexusDestination[] {
  if (!Array.isArray(value) || value.length > 24) return [];
  const seen = new Set<string>();
  const destinations: NexusDestination[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const id = cleanLabel(item.id, 80), name = cleanLabel(item.name), route = cleanLabel(item.route, 80);
    const tag = cleanLabel(item.tag, 120) ?? 'CMC NEXUS destination';
    const description = cleanLabel(item.description, 700);
    if (!id || !SAFE_ID.test(id) || !name || !route || !SAFE_ID.test(route) || !description || seen.has(id)) continue;
    seen.add(id);
    const aliases = Array.isArray(item.aliases)
      ? item.aliases.slice(0, 32).map(alias => cleanLabel(alias, 100)).filter((alias): alias is string => Boolean(alias))
      : [];
    const modules: NexusModuleDestination[] = [];
    const moduleRoutes = new Set<string>();
    if (Array.isArray(item.modules)) {
      for (const rawModule of item.modules.slice(0, 80)) {
        if (!rawModule || typeof rawModule !== 'object') continue;
        const module = rawModule as Record<string, unknown>;
        const title = cleanLabel(module.title, 140), moduleRoute = cleanLabel(module.route, 80);
        // The admin directory remains deliberately excluded from public voice actions.
        if (!title || !moduleRoute || !SAFE_ID.test(moduleRoute) || moduleRoute === 'users-admin' || moduleRoutes.has(moduleRoute)) continue;
        moduleRoutes.add(moduleRoute);
        modules.push(Object.freeze({ title, route: moduleRoute }));
      }
    }
    destinations.push(Object.freeze({
      id, name, route, tag, description, aliases: Object.freeze(aliases), modules: Object.freeze(modules),
    }));
  }
  return Object.freeze(destinations);
}
