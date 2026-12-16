import type { VoiceContext, VoicePage } from './types';

export interface VoiceContextResolution { readonly targetPageId: string | null; readonly usedReference: boolean; }

/** Resolves short-lived references only to a page or node present in the active registry. */
export function resolveVoiceContext(normalized: string, context: VoiceContext, pages: readonly VoicePage[] = []): VoiceContextResolution {
  const localReference = /\b(here|this section|this destination|this page)\b/.test(normalized);
  const referential = localReference || /\b(there|that page|that one|it|the first one|the last one)\b/.test(normalized);
  if (!referential) return { targetPageId: null, usedReference: false };
  if (localReference && context.currentSphereNode) {
    const selected = pages.find((page) => page.nexusNodeId === context.currentSphereNode && !page.nexusModuleRoute);
    if (selected) return { targetPageId: selected.id, usedReference: true };
  }
  if (localReference && context.currentRoute) {
    const current = pages.find((page) => page.route === context.currentRoute);
    if (current) return { targetPageId: current.id, usedReference: true };
  }
  const remembered = context.recentDestination;
  if (remembered) {
    const directPage = pages.find((page) => page.id === remembered || page.route === remembered);
    const nodePage = pages.find((page) => page.nexusNodeId === remembered && !page.nexusModuleRoute)
      ?? pages.find((page) => page.nexusNodeId === remembered);
    const page = directPage ?? nodePage;
    if (page) return { targetPageId: page.id, usedReference: true };
  }
  if (normalized.includes('there') && pages.some((page) => page.route === context.currentRoute)) {
    const page = pages.find((candidate) => candidate.route === context.currentRoute);
    if (page) return { targetPageId: page.id, usedReference: true };
  }
  return { targetPageId: null, usedReference: true };
}
