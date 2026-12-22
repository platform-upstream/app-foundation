// The prop playground under a component page's first example: the component live, one control per
// prop (made from its TypeScript type in components.json, with the kit's own controls) and the
// JSX of the current choice to copy. Which component and its starting props: content/playground.yaml.
import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import * as Kit from '@ds/Design';
import { Field, HeadingLevel, NumberField, Segment, Select, SwitchButton, TextAction } from '@ds/Design';
import { copyText } from './copy';
import type { ComponentProps, PlaygroundData } from './data';
import { CodeLines } from './Inline';

type Value = string | number | boolean | null;
type Control =
  | { prop: string; kind: 'bool' }
  | { prop: string; kind: 'choice'; options: (string | number)[]; optional: boolean }
  | { prop: string; kind: 'text' }
  | { prop: string; kind: 'number' };

const SKIP = new Set(['className', 'id', 'style', 'ref', 'key']);

/** The control a prop type gets, or null (functions, objects, elements). */
function controlOf(name: string, type: string, required: boolean, types: Record<string, (string | number)[]>): Control | null {
  if (SKIP.has(name)) return null;
  const parts = type.split(' | ').map((p) => p.trim()).filter((p) => p !== 'null' && p !== 'undefined');
  if (parts.length === 1 && parts[0] === 'boolean') return { prop: name, kind: 'bool' };
  if (parts.length === 1 && parts[0] === 'number') return { prop: name, kind: 'number' };
  if (parts.length === 1 && (parts[0] === 'string' || parts[0] === 'ReactNode')) return { prop: name, kind: 'text' };
  const options: (string | number)[] = [];
  for (const p of parts) {
    const lit = /^'([^']*)'$/.exec(p);
    if (lit) options.push(lit[1]!);
    else if (/^\d+$/.test(p)) options.push(Number(p));
    else if (types[p]) options.push(...types[p]!);
    else return null;
  }
  return options.length ? { prop: name, kind: 'choice', options: [...new Set(options)], optional: !required } : null;
}

const jsxValue = (v: Value) => (typeof v === 'string' ? `"${v.replace(/"/g, '&quot;')}"` : `{${JSON.stringify(v)}}`);

export function Playground({ data, comp }: { data: PlaygroundData; comp: ComponentProps }) {
  const Component = (Kit as unknown as Record<string, ComponentType<Record<string, unknown>>>)[data.component];
  const hidden = new Set(data.hide ?? []);
  const controls = useMemo(() => comp.props
    .filter((p) => !hidden.has(p.name) && !(data.state && p.name === 'onChange'))
    .map((p) => controlOf(p.name, p.type, p.required, data.types))
    .filter((c): c is Control => c != null)
    // The props it starts with first, then the rest in source order
    .sort((a, b) => Number(b.prop in data.props) - Number(a.prop in data.props))
    // Switches last, as a block of rows under the fields and segments
    .sort((a, b) => Number(a.kind === 'bool') - Number(b.kind === 'bool')), [comp, data]); // eslint-disable-line react-hooks/exhaustive-deps
  const [values, setValues] = useState<Record<string, Value>>(() => ({ ...data.props }));
  const set = (prop: string, v: Value) => setValues((s) => ({ ...s, [prop]: v }));
  const live: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) if (v !== '' && v != null && !(typeof v === 'boolean' && !v && !data.props[k])) live[k] = v;
  if (data.state) {
    live[data.state] = values[data.state];
    live.onChange = (v: unknown) => set(data.state!, (v as { target?: { value: string } })?.target ? (v as { target: { value: string } }).target.value : v as Value);
  }
  const { children, ...attrs } = live as { children?: ReactNode } & Record<string, unknown>;
  const code = useMemo(() => {
    const parts = Object.entries(attrs).filter(([k]) => k !== 'onChange').map(([k, v]) => (v === true ? k : `${k}=${jsxValue(v as Value)}`));
    if (data.state) parts.push(`onChange={${data.state === 'checked' ? 'setChecked' : 'setValue'}}`);
    const open = `<${data.component}${parts.length ? ` ${parts.join(' ')}` : ''}`;
    const one = children != null && children !== '' ? `${open}>${String(children)}</${data.component}>` : `${open} />`;
    if (one.length <= 44) return one;
    // Longer: one prop per line, as a formatter writes it (no word torn on a phone)
    const head = `<${data.component}\n${parts.map((p) => `  ${p}`).join('\n')}`;
    return children != null && children !== '' ? `${head}\n>\n  ${String(children)}\n</${data.component}>` : `${head}\n/>`;
  }, [attrs, children, data]);
  if (!Component) return null;
  const id = `pg-${data.component}`;
  return (
    <section className="docs-playground" aria-labelledby={id}>
      <h2 id={id} className="docs-playground__title">Playground: {data.component}</h2>
      <div className="docs-playground__body">
        <div className="docs-playground__stage" lang="de">
          <div className="docs-playground__item"><HeadingLevel level={3}><Component {...attrs}>{children}</Component></HeadingLevel></div>
        </div>
        <div className="docs-playground__controls">
          {controls.map((c) => {
            const v = values[c.prop];
            const label = c.prop === 'children' ? 'children (text)' : c.prop;
            if (c.kind === 'bool') return <SwitchButton key={c.prop} size="small" checked={Boolean(v)} onChange={(x) => set(c.prop, x)}>{c.prop}</SwitchButton>;
            if (c.kind === 'number') return <NumberField key={c.prop} label={label} value={typeof v === 'number' ? v : null} onChange={(x) => set(c.prop, x)} />;
            if (c.kind === 'text') return <Field key={c.prop} label={label} value={v == null ? '' : String(v)} onChange={(e) => set(c.prop, e.target.value)} autoComplete="off" />;
            const opts = (c.optional ? ['', ...c.options] : c.options).map((o) => ({ value: String(o), label: o === '' ? 'default' : String(o) }));
            const pick = (x: string) => set(c.prop, x === '' ? null : typeof c.options[0] === 'number' && /^\d+$/.test(x) ? Number(x) : x);
            // A segment while its longest word fits an equal part of the control column (280 on a desktop, 288 at 320), else a select
            return opts.length <= 4 && opts.length * Math.max(...opts.map((o) => o.label.length)) <= 24
              ? <div key={c.prop} className="docs-playground__seg"><span className="docs-playground__label">{c.prop}</span><Segment small label={c.prop} value={v == null ? '' : String(v)} onChange={pick} options={opts} /></div>
              : <Select key={c.prop} label={c.prop} value={v == null ? '' : String(v)} onChange={(e) => pick(e.target.value)}>{opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>;
          })}
        </div>
      </div>
      <div className="docs-playground__code">
        <pre tabIndex={0} aria-label="Code"><code><CodeLines code={code} /></code></pre>
        <TextAction icon="copy" muted onClick={() => void copyText(code, 'Code')}>Copy</TextAction>
      </div>
    </section>
  );
}
