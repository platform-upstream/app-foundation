// The foundation visuals (src/visuals) load with the pages that use them, not with every page:
// loadPage awaits loadVisuals before the page renders (also in the prerender), so the first
// render and the hydration see the same markup.
import { createElement, type ComponentType } from 'react';

type Visual = ComponentType<{ id: string; arg: string | null }>;
let visual: Visual | null = null;

export async function loadVisuals(): Promise<void> {
  visual ??= (await import('./visuals')).VisualWidget;
}

export function LazyVisual(props: { id: string; arg: string | null }) {
  return visual ? createElement(visual, props) : null;
}
