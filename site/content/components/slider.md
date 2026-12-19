---
title: Slider
group: Inputs
summary: A value on a range, with the value large next to the label, a scale under the track, an optional marked standard and −/+ for fine steps; it saves once when the gesture ends.
components: [Slider]
classes: [.ds-slider-field, .ds-slider]
related: [components/stepper, components/field, components/segment, patterns/forms]
---

A `Slider` sets a number between `min` and `max`. The value stands large next to the label, a
scale sits under the track (`scale`), a standard can be marked (`mark`) and `stepper` adds −/+
buttons for fine steps. The value moves inside the slider while the finger or the keys move it
(`onChange`) and is committed once when the gesture ends (`onCommit`); nothing jumps back while the
save answers.

<!-- example: slider/basic -->

## When to use

- A share, a rate or a level where the position on the range matters: a savings rate, a share in %, a volume.
- A value with a recommended standard: `mark` shows it on the track and in bold on the scale.
- Fine control on a phone: `stepper` gives −/+ beside the track.

## When not to use

- An exact value a person knows (an amount, an interest rate from a contract): `Field` with `inputMode="decimal"`.
- A small whole count (portions, people): `Stepper`.
- Two to five named levels (leicht, mittel, schwer): `Segment`.

<!-- example: slider/scale -->

## Rules

- MUST `slider.commit` Save in `onCommit`, not in `onChange`: `onChange` runs on every move, `onCommit` once on release, after the keys or −/+ rest (`SLIDER_COMMIT_MS`, 400 ms), or on blur.
- MUST `slider.format` Give `format` (or `valueText`) so the value and the scale read with their unit ("20 %", "CHF 500"); the same words are the spoken value.
- MUST `slider.step` Choose `step` so every reachable value makes sense (5 % steps for a share, not 1 % when nobody needs it).
- SHOULD `slider.scale` Show `scale` (true for round values from min to max, or the values) when the ends are not obvious.
- SHOULD `slider.stepper` Add `stepper` (with spoken names) when a person needs a value between two thumb positions on a phone.
- NEVER `slider.own` No own range input or slider: `<input type="range">` is a raw input (`field.kit-only`).

## Do and don't

::: do slider/do-format
The value and the scale with the unit; the standard marked.
:::

::: dont slider/dont-bare
A bare number without unit or scale: nobody knows what 20 means here.
:::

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
