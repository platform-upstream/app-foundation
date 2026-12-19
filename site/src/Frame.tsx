// The example frame (/frame/?ex=<example id>): one example alone in its own document, so it meets
// the real viewport (a phone, tablet or desktop width) with the module's media queries and
// useBreakpoint. Docs pages show it in an <iframe> (the viewport switch, the templates). Brand,
// theme and presets follow the site's stored choice, also when it changes in the page around it.
import { StrictMode, useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { HeadingLevel, Toasts } from '@ds/Design';
import { applyPresets } from '@ds/design-core';
import { exampleModules } from './data';

/** The stored brand, theme and presets onto <html> (as index.html's inline script does). */
function applyStored() {
  const d = document.documentElement;
  d.lang = 'de'; // the examples speak German (hyphenation, screen readers)
  try {
    const b = localStorage.getItem('docs.brand');
    if (b) d.dataset.brand = b;
    const t = localStorage.getItem('docs.theme');
    d.dataset.theme = t === 'dark' || t === 'light' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    for (const a of [...d.attributes]) if (a.name.startsWith('data-ds-') && !a.name.endsWith('-choice')) d.removeAttribute(a.name);
    const p = JSON.parse(localStorage.getItem('docs.presets') ?? 'null') as { brand: string; attrs: Record<string, string> } | null;
    if (p && p.brand === d.dataset.brand) for (const [k, v] of Object.entries(p.attrs)) if (/^data-ds-[a-z-]+$/.test(k)) d.setAttribute(k, v);
    else applyPresets(d, true);
  } catch { /* private mode */ }
}

function Frame({ id }: { id: string }) {
  const [Component, setComponent] = useState<ComponentType | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const load = exampleModules[`../content/examples/${id}.tsx`];
    if (!load) { setMissing(true); return; }
    void load().then((m) => setComponent(() => m.default));
  }, [id]);
  useEffect(() => {
    // The brand builder around the frame sends its brand keys: a style on :root after the brands
    // (unlayered, so it wins over the layer design.brand), then the presets from the new CSS
    let brand: Record<string, string> | null = null;
    const apply = () => {
      if (!brand) return;
      let style = document.getElementById('docs-live-brand');
      if (!style) { style = document.createElement('style'); style.id = 'docs-live-brand'; document.head.append(style); }
      style.textContent = `:root { ${Object.entries(brand).filter(([k, v]) => /^--brand-[a-z0-9-]+$/.test(k) && /^[#\w-]+$/.test(v)).map(([k, v]) => `${k}: ${v};`).join(' ')} }`;
      applyPresets(document.documentElement, true);
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || (e.data as { type?: string })?.type !== 'docs-brand') return;
      brand = (e.data as { vars: Record<string, string> }).vars;
      apply();
    };
    const onStorage = () => { applyStored(); apply(); };
    addEventListener('message', onMessage);
    addEventListener('storage', onStorage);
    return () => { removeEventListener('message', onMessage); removeEventListener('storage', onStorage); };
  }, []);
  if (missing) return <p className="docs-frame__missing">No example {id}.</p>;
  if (!Component) return null;
  // A whole screen (templates/*) fills the window; a single example gets the page's padding
  return id.startsWith('templates/')
    ? <><Component /><Toasts label="Meldungen" /></>
    : <main className="docs-frame"><HeadingLevel level={1}><Component /></HeadingLevel><Toasts label="Meldungen" /></main>;
}

export function mountFrame() {
  applyStored();
  const id = new URLSearchParams(location.search).get('ex') ?? '';
  document.documentElement.classList.add('docs-frame-doc');
  document.title = `${id} · Example`;
  createRoot(document.getElementById('root')!).render(<StrictMode><Frame id={id} /></StrictMode>);
}
