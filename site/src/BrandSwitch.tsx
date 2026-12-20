// The brand of the examples as four swatches (header, menu, home page).
import { useRef, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { BRANDS, brandFontsReady, type BrandId } from './prefs';
import { pointOf } from './reveal';

/**
 * The brand of the examples: four swatches (a radio group), the chosen one ringed. A brand applies
 * once its fonts are in (fetched on hover or focus already), so the page never reflows twice.
 */
export function BrandSwitch({ brand, onChange, large }: { brand: BrandId; onChange: (b: BrandId, at?: { clientX: number; clientY: number } | null) => void; large?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = (e: ReactKeyboardEvent) => {
    const i = BRANDS.findIndex((b) => b.id === brand);
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = BRANDS[(i + d + BRANDS.length) % BRANDS.length]!;
    void brandFontsReady(next.id).then(() => onChange(next.id));
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>(`[data-brand-id="${next.id}"]`)?.focus());
  };
  return (
    <div ref={ref} className="docs-brands" data-large={large ? '' : undefined} role="radiogroup" aria-label="Brand of the examples" onKeyDown={key}>
      {BRANDS.map((b) => (
        <button key={b.id} type="button" role="radio" aria-checked={brand === b.id} tabIndex={brand === b.id ? 0 : -1} data-brand-id={b.id} className="docs-brands__item" title={large ? undefined : b.label} onPointerEnter={() => void brandFontsReady(b.id)} onFocus={() => void brandFontsReady(b.id)} onClick={(e) => { const at = pointOf(e); void brandFontsReady(b.id).then(() => onChange(b.id, at)); }} style={{ '--swatch': b.core, '--swatch-end': b.end } as CSSProperties}>
          <span className="docs-brands__dot" aria-hidden="true" />
          <span className={large ? 'docs-brands__name' : 'docs-sr'}>{b.label}</span>
        </button>
      ))}
    </div>
  );
}

