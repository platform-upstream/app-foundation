# Slider

> A value on a range, with the value large next to the label, a scale under the track, an optional marked standard and −/+ for fine steps; it saves once when the gesture ends.

Source: https://platform-upstream.github.io/app-foundation/components/slider/

Status: Stable · since v1.23.0 · last changed v1.23.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Slider } from './foundation/Design.js';
```

A `Slider` sets a number between `min` and `max`. The value stands large next to the label, a
scale sits under the track (`scale`), a standard can be marked (`mark`) and `stepper` adds −/+
buttons for fine steps. The value moves inside the slider while the finger or the keys move it
(`onChange`) and is committed once when the gesture ends (`onCommit`); nothing jumps back while the
save answers.

**Example: Slider with a saved value.** onChange follows every move; onCommit runs once when the gesture ends, the place to save.

```tsx
import { useState } from 'react';
import { Slider } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [share, setShare] = useState(50);
  return (
    <Slider
      label="Anteil für mich"
      value={share}
      min={0}
      max={100}
      step={5}
      onChange={setShare}
      onCommit={(v) => toast(`Gespeichert: ${v} %`)}
      format={(v) => `${v} %`}
      help={`${share} % der Ausgabe`}
    />
  );
}
```

## When to use

- A share, a rate or a level where the position on the range matters: a savings rate, a share in %, a volume.
- A value with a recommended standard: `mark` shows it on the track and in bold on the scale.
- Fine control on a phone: `stepper` gives −/+ beside the track.

## When not to use

- An exact value a person knows (an amount, an interest rate from a contract): `NumberField`.
- A small whole count (portions, people): `Stepper`.
- Two to five named levels (leicht, mittel, schwer): `Segment`.

**Example: Scale, mark and −/+.** scale shows round values under the track, mark a standard in bold, stepper adds −/+ for fine steps.

```tsx
import { useState } from 'react';
import { Slider } from './foundation/Design.js';

export default function Example() {
  const [rate, setRate] = useState(15);
  return (
    <Slider
      label="Sparquote"
      value={rate}
      min={0}
      max={40}
      onChange={setRate}
      format={(v) => `${v} %`}
      scale
      mark={20}
      stepper={{ less: 'Ein Prozent weniger', more: 'Ein Prozent mehr' }}
      help="Empfohlen sind 20 % des Lohns."
    />
  );
}
```

## Rules

- MUST `slider.commit` Save in `onCommit`, not in `onChange`: `onChange` runs on every move, `onCommit` once on release, after the keys or −/+ rest (`SLIDER_COMMIT_MS`, 400 ms), or on blur.
- MUST `slider.format` Give `format` (or `valueText`) so the value and the scale read with their unit ("20 %", "CHF 500"); the same words are the spoken value.
- MUST `slider.step` Choose `step` so every reachable value makes sense (5 % steps for a share, not 1 % when nobody needs it).
- SHOULD `slider.scale` Show `scale` (true for round values from min to max, or the values) when the ends are not obvious.
- SHOULD `slider.stepper` Add `stepper` (with spoken names) when a person needs a value between two thumb positions on a phone.
- NEVER `slider.own` No own range input or slider: `<input type="range">` is a raw input (`field.kit-only`).

## Do and don't

**Do:** The value and the scale with the unit; the standard marked.

```tsx
import { useState } from 'react';
import { Slider } from './foundation/Design.js';

export default function Example() {
  const [rate, setRate] = useState(20);
  return <Slider label="Sparquote" value={rate} min={0} max={40} onChange={setRate} format={(v) => `${v} %`} scale mark={20} />;
}
```

**Don't:** A bare number without unit or scale: nobody knows what 20 means here.

```tsx
import { useState } from 'react';
import { Slider } from './foundation/Design.js';

export default function Example() {
  const [rate, setRate] = useState(20);
  return <Slider label="Sparquote" value={rate} min={0} max={40} onChange={setRate} />;
}
```

## Accessibility

- The track is a `role="slider"` element in the tab order, named by the label (`aria-labelledby`), with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext` from `valueText` or `format`.
- Help and error are linked with `aria-describedby`; `error` sets `aria-invalid`.
- The −/+ buttons are named by `stepper.less` and `stepper.more` and turn off at the ends.
- On touch, a gesture the page takes for scrolling sets nothing; a tap on the track sets the value once.
- `disabled` takes the slider out of the tab order and marks it `aria-disabled`.

## Keyboard

| Key | Action |
|---|---|
| Arrow right, Arrow up | One `step` up |
| Arrow left, Arrow down | One `step` down |
| Page up, Page down | About a tenth of the range up or down |
| Home, End | To `min` or `max` |

## Content

- The label names the quantity: "Sparquote", "Anteil für mich".
- The help says what the value means in words: "20 % des Lohns".
- Scale values are round and few (up to five).

## Props

### Slider

A slider with its value next to the label and a scale under the track. The value lives in the slider while it moves and is committed when the gesture ends; it stays shown until `value` follows, so a save that answers later never jumps back. A tap on the track sets the value once; on touch, a gesture the page takes for scrolling sets nothing.

German search terms: Schieberegler, Regler, Wert, Bereich, Prozent, einstellen, schieben.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `number` |  |  |
| `min` (required) | `number` |  |  |
| `max` (required) | `number` |  |  |
| `label` (required) | `ReactNode` |  | The visible label above the field (also its accessible name); never only a placeholder. |
| `step` | `number` | `1` |  |
| `onChange` | `(v: number) => void` |  | Every move while dragging or stepping (the value the slider shows). |
| `onCommit` | `(v: number) => void` |  | Once the gesture ends: on release, after the keys or −/+ rest, on blur. Save here. |
| `valueText` | `string` |  | The value as words (the big value next to the label and aria-valuetext); default `format`. |
| `format` | `(v: number) => string` |  | Formats a value for the value and the scale ("2 %", "CHF 500"). |
| `scale` | `boolean \| number[]` |  | Scale values under the track: true for round ones from min to max, or the values. |
| `mark` | `number` |  | A marked value on the track and the scale (the standard or the advice). |
| `stepper` | `{ less: string; more: string }` |  | −/+ buttons for fine steps, with their spoken names. |
| `disabled` | `boolean` |  |  |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `help` | `ReactNode` |  | A sentence under the field that helps to fill it ("Komma oder Punkt, beides geht."). |
| `error` | `ReactNode` |  | The error under the field, a sentence with the way out ("Bitte einen Betrag eingeben."); it replaces the help, marks the field invalid and is linked to it (aria-describedby). |
| `className` | `string` |  | Classes on the field's frame (its width in a layout); never a look of its own. |

## Changes

- v1.23.0: `Slider` is a building block of its own (no native range input): the value next to the label, large and live while dragging (`format`), a scale under the track (`scale`: true for round values with both ends, or the values), a marked value (`mark`), −/+ buttons (`stepper={{ less, more }}`, their spoken names), a 44 target on touch, keys (arrows, Page Up/Down a tenth, Home/End). New `onCommit`: called once when the gesture ends (release, keys or −/+ resting 400 ms, blur); save there, not in `onChange`. The slider keeps the committed value until `value` follows, so a save that answers late never jumps back. A tap on the track sets one value; on touch a gesture the page takes for a scroll sets nothing. The old props (`label`, `value`, `min`, `max`, `step`, `onChange`, `valueText`, `help`) keep working. Apps replace their own range inputs and draft hooks (Finance: `RangeInput`, `useSliderDraft`, the sliders in pension and investments) with `Slider` and `onCommit`. Cause of the jump in the own versions: the draft was dropped on release before the saved value came back, so the slider showed the old value for a moment.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Stepper](https://platform-upstream.github.io/app-foundation/components/stepper.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
