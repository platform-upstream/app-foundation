// The round-2 alternatives as switches: the owner compares them on a phone, a tablet and a desktop.
// The state lives in the URL only (?shape=…&surface=…), nothing is stored.
import { Segment, Select } from '../foundation/Design.js';
import { VARIANTS, VARIANT_LABELS, type VariantKey, type Variants } from '../lab.js';

export function LabVariants({ value, onChange, keys = (Object.keys(VARIANTS) as VariantKey[]).filter((k) => k !== 'tabaccent' && k !== 'vt' && k !== 'tiles') }: {
  value: Variants;
  onChange: <K extends VariantKey>(key: K, v: Variants[K]) => void;
  keys?: VariantKey[];
}) {
  return (
    <div className="lab-variants">
      {keys.map((k) => (
        <div key={k} className="lab-variant">
          <span className="lab-variant__label" aria-hidden="true">{VARIANT_LABELS[k].title}</span>
          {/* Five steps (radii, shadow: F164) do not fit a segment on a phone: a select */}
          {VARIANTS[k].length > 3 ? (
            <Select label={VARIANT_LABELS[k].title} hideLabel bare value={value[k] as string} onChange={(e) => onChange(k, e.target.value as Variants[typeof k])}>
              {(VARIANTS[k] as readonly string[]).map((o) => <option key={o} value={o}>{(VARIANT_LABELS[k].options as Record<string, string>)[o]}</option>)}
            </Select>
          ) : (
            <Segment label={VARIANT_LABELS[k].title} value={value[k] as string}
              onChange={(v) => onChange(k, v as Variants[typeof k])}
              options={(VARIANTS[k] as readonly string[]).map((o) => ({ value: o, label: (VARIANT_LABELS[k].options as Record<string, string>)[o] }))} />
          )}
        </div>
      ))}
    </div>
  );
}
