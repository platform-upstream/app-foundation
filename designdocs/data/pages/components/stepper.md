# Stepper

> A − value + control for a small whole count, such as portions, people or nights.

Source: https://platform-upstream.github.io/app-foundation/components/stepper/

Status: Stable · since v1.24.0 · last changed v1.44.2 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Stepper } from './foundation/Design.js';
```

A `Stepper` changes a number by `step` between `min` and `max`: a minus button, the value, a plus
button. `text` writes the value as words ("3 Portionen"). It fits a section head's action or a
row's end.

**Example: Stepper with a unit.** text writes the value with its unit; the buttons turn off at min and max.

```tsx
import { useState } from 'react';
import { Stepper } from './foundation/Design.js';

export default function Example() {
  const [count, setCount] = useState(4);
  return (
    <Stepper label="Portionen" value={count} min={1} max={12} onChange={setCount} less="Eine Portion weniger" more="Eine Portion mehr" text={(v) => (v === 1 ? '1 Portion' : `${v} Portionen`)} />
  );
}
```

## When to use

- A small count that changes by one or a few: portions of a recipe, people, nights, copies.
- A number beside a row or in a section head, where a field would be too heavy.

## When not to use

- A value on a wide range (0 to 100 %, an amount): `Slider` (it has its own −/+ with `stepper`) or a `NumberField`.
- An amount of money or any number with decimals typed by hand: `Field`.
- One of a few named values (klein, mittel, gross): `Segment` or `ChipRow single`.

**Example: In a section head and a row end.** The stepper fits a section head's action and a row's end.

```tsx
import { useState } from 'react';
import { Group, Row, SectionHead, Stepper } from './foundation/Design.js';

export default function Example() {
  const [portions, setPortions] = useState(2);
  const [eggs, setEggs] = useState(2);
  return (
    <div>
      <SectionHead title="Zutaten" action={<Stepper label="Portionen" text={(n) => `${n} Port.`} value={portions} min={1} max={12} onChange={setPortions} less="Eine Portion weniger" more="Eine Portion mehr" />} />
      <Group>
        <Row title="Mehl" value={`${portions * 125} g`} />
        <Row title="Eier" end={<Stepper label="Eier" value={eggs} min={0} max={12} onChange={setEggs} less="Ein Ei weniger" more="Ein Ei mehr" />} />
      </Group>
    </div>
  );
}
```

## Rules

- MUST `stepper.bounds` Set `min` and `max` the data allows; the module turns the button off at each end, so a person cannot step out of range.
- MUST `stepper.button-names` `less` and `more` name the change with the unit ("Eine Portion weniger", "Eine Portion mehr"), never "Minus" and "Plus".
- MUST `stepper.label` `label` names the whole control ("Portionen"); it is the group's spoken name.
- SHOULD `stepper.text` Use `text` to write the value with its unit ("3 Portionen", "2 Nächte") when the number alone is unclear.
- SHOULD `stepper.instant` A step takes effect at once (the recipe scales); no Save button for a stepper.
- NEVER `stepper.typing` No stepper for values a person would rather type (a year, a postcode, an amount): use `Field`.

## Do and don't

**Do:** The value with its unit, the buttons named by what they change.

```tsx
import { useState } from 'react';
import { Stepper } from './foundation/Design.js';

export default function Example() {
  const [people, setPeople] = useState(2);
  return <Stepper label="Personen" value={people} min={1} max={8} onChange={setPeople} less="Eine Person weniger" more="Eine Person mehr" text={(v) => (v === 1 ? '1 Person' : `${v} Personen`)} />;
}
```

**Don't:** A stepper for an amount: reaching 1’240 takes hundreds of taps. Use a field.

```tsx
import { useState } from 'react';
import { Stepper } from './foundation/Design.js';

export default function Example() {
  const [amount, setAmount] = useState(840);
  return <Stepper label="Betrag" value={amount} min={0} onChange={setAmount} less="Weniger" more="Mehr" text={(v) => `CHF ${v}`} />;
}
```

## Accessibility

- A `group` named by `label`; the two buttons are named by `less` and `more`.
- The value is an `<output aria-live="polite">`: each step is announced.
- At `min` or `max` the button is `disabled`; `disabled` on the stepper turns both off.
- Both buttons are 44 targets on touch.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves between the minus and the plus button |
| Enter, Space | Steps down or up by `step` |

## Content

- `label`: the counted thing as a plural noun ("Portionen", "Personen").
- `text`: the number and the unit, singular for one ("1 Portion", "3 Portionen").
- `less` and `more`: "Eine Portion weniger", "Eine Portion mehr".

## Anatomy and tokens

Marked on the example Stepper with a unit. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Stepper: Less and more around the value | `.ds-stepper` | `gap`: `--ds-space-8` |
| 2 | Value: The number, read out on change | `.ds-stepper__value` | `min-width`: `--ds-target`, `font-family`: `--ds-font-numeric`, `font-size`: `--ds-type-16`, `font-weight`: `--ds-weight-semibold` |

## Props

### Stepper

− value + on its own (out of the Slider): 44 targets, the value between them; fits a section head's action or a row's end. `text` writes the value ("3 Portionen"). At min or max the button is aria-disabled, not disabled: it keeps the focus (a disabled button drops it to the page).

German search terms: Anzahl, Menge, plus, minus, erhöhen, verringern, zählen, Zahl.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `number` |  | The current number. |
| `onChange` (required) | `(value: number) => void` |  | Called with the new value after a press. |
| `label` (required) | `string` |  | The group's name for screen readers ("Portionen"). |
| `less` (required) | `string` |  | The minus button's name ("Weniger"). |
| `more` (required) | `string` |  | The plus button's name ("Mehr"). |
| `min` | `number` | `-Infinity` | The lowest value; the minus button stops there (default no limit). |
| `max` | `number` | `Infinity` | The highest value; the plus button stops there (default no limit). |
| `step` | `number` | `1` | How much one press changes the value (default 1); the result snaps to the step. |
| `text` | `(value: number) => ReactNode` |  | Writes the value ("3 Portionen"); default the bare number. |
| `disabled` | `boolean` |  | Both buttons off (the value still shows). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.36.0: `Stepper`: the value never wraps.
- v1.32.0: The `Stepper`'s and the slider stepper's −/+ at min/max are `aria-disabled` (still dimmed) and keep the focus; `disabled` only when the whole control is.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Slider](https://platform-upstream.github.io/app-foundation/components/slider.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
