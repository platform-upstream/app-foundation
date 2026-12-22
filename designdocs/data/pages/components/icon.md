# Icon

> A stroke icon by name, sized and coloured by the slot it stands in.

Source: https://platform-upstream.github.io/app-foundation/components/icon/

Status: Stable · since v1.23.0 · last changed v1.48.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Icon } from './foundation/Design.js';
```

`Icon` draws one glyph of the module's line set (Lucide, `design-icons.ts`) as an inline SVG. Most
of the time you do not render it yourself: every `icon` prop (Button, Row lead via IconChip,
Status, SectionHead, tabs, sidebar) takes the name and renders it. The full set with keywords is
on the Icons page under Foundations.

**Example: Icons by name.** Stroke icons from design-icons.ts; size and colour come from the slot they stand in. Without label they are decorative.

```tsx
import { Icon } from './foundation/Design.js';

const NAMES = ['calendar', 'receipt', 'wallet', 'mail', 'bell', 'search', 'settings', 'trash'] as const;

export default function Example() {
  return (
    <div className="ds-actions--row">
      {NAMES.map((n) => <Icon key={n} name={n} />)}
      <Icon name="alert" label="Warnung" />
    </div>
  );
}
```

## When to use

- An icon in an own slot of the app's markup, next to words: `<Icon name="calendar" />`.
- An icon that carries meaning on its own (no words beside it): `<Icon name="alert" label="Warnung" />`.
- A glyph the set lacks: `registerIcons({ name: '<svg inner markup>' })` once at start, then use the name like a built-in one.
- An app's own icon component: pass the element (`icon={<MyIcon className="ds-i" />}`) to any `icon` prop.

## When not to use

- An icon in a coloured tile (a row lead, a category): `IconChip`.
- A button with only an icon: `IconButton` with a `label`.
- A logo of a bank, a shop or an app: `LogoTile` or `LogoLead`.
- A picture or illustration: an `<img>`; icons are line drawings at text size.

**Example: An own glyph with registerIcons.** Register the app's glyphs once at start (24-grid stroke SVG inner markup from the app's code); every icon prop can then name them.

```tsx
import { Button, Group, IconChip, Row, registerIcons } from './foundation/Design.js';

registerIcons({
  meter: '<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4"/><path d="M8 5.5V3h8v2.5"/>',
});

export default function Example() {
  return (
    <div className="ds-stack">
      <Group label="Zähler">
        <Row title="Stromzähler" subtitle="Stand 30. November" lead={<IconChip icon="meter" color={3} />} />
      </Group>
      <div className="ds-actions--row">
        <Button icon="meter">Zählerstand erfassen</Button>
      </div>
    </div>
  );
}
```

**Example: An own icon component.** Every icon prop also takes a React element. Give an own stroke icon the class ds-i and each slot sizes and strokes it like the module's glyphs.

```tsx
import { Button, IconChip } from './foundation/Design.js';

function Sprout({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M12 21v-9" />
      <path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z" />
      <path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z" />
    </svg>
  );
}

export default function Example() {
  return (
    <div className="ds-actions--row">
      <IconChip icon={<Sprout className="ds-i" />} color={2} />
      <Button icon={<Sprout className="ds-i" />}>Pflanze hinzufügen</Button>
    </div>
  );
}
```

## Rules

- MUST `icon.known-names` Use only names of `design-icons.ts` (`icon="plus"`); an own glyph goes in with `registerIcons`. The lint rule `icon-name` fails on an unknown name, and the icon renders empty.
- MUST `icon.label-alone` An icon that is the only carrier of meaning has a `label`; an icon beside words has none (it stays `aria-hidden`).
- MUST `icon.static-markup` Glyph markup comes from the app's code, never from data or a server response: `Icon` sets it as inner HTML.
- SHOULD `icon.ds-i` An own icon component takes `className="ds-i"`, so every slot sizes and strokes it like the module's glyphs, without own CSS.
- SHOULD `icon.one-meaning` One meaning, one glyph across the app (`receipt` for bills everywhere).
- NEVER `icon.own-size` No own size, stroke width or colour on an icon: the slot decides (`.ds-i` and the component around it).
- NEVER `icon.string-element` No string other than a name in an `icon` prop: a string is read as a name, so text or emoji renders nothing.

## Do and don't

**Do:** `calendar` is in the set: the button shows its glyph.

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button icon="calendar">Termin</Button>
    </div>
  );
}
```

**Don't:** `calender` is a typo: the slot stays empty (and the console warns in development).

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button icon="calender">Termin</Button>
    </div>
  );
}
```

## Accessibility

- Without `label` the SVG is `aria-hidden` and not focusable: decoration next to words.
- With `label` it is `role="img"` with that name.
- An icon never is the only way to tell a state: a `Status` has words, a warning a text.

## Content

- `label`: what the icon means here, in the app's language, a noun or short phrase ("Warnung", "Wiederkehrend"); not the glyph's name ("Dreieck").
- Glyph names in code are the set's names in English (`calendar`, `receipt`); look them up in the icon browser.

## Props

### Icon

A Lucide stroke icon (design-icons.ts) or a registered glyph. Markup is from the static set, never from data. An unknown name renders empty (and warns in development).

German search terms: Symbol, Piktogramm, Zeichen, Bildchen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `name` (required) | `IconName \| (string & {})` |  | The icon's name: one of the built-in set, a glyph from `registerIcons`, or a key of `extra`. |
| `className` | `string` |  | Extra classes (size and colour come from the surrounding component). |
| `label` | `string` |  | Makes the icon an image with this name; without it the icon is decorative. |
| `extra` | `Record<string, string>` |  | App-owned glyphs in the same format (SVG inner markup), looked up before the set. |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'` |  | 16, 18, 22 or 28; without it the surrounding component sizes the icon. |

## Related

- [Icons](https://platform-upstream.github.io/app-foundation/foundations/icons.md)
- [Icon chip and leads](https://platform-upstream.github.io/app-foundation/components/icon-chip.md)
- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
