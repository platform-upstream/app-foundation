---
title: Stepper
group: Inputs
summary: A − value + control for a small whole count (portions, people, nights), with 44 targets and the value between the buttons.
components: [Stepper]
classes: [.ds-stepper]
related: [components/slider, components/field, components/section-head, components/list]
---

A `Stepper` changes a number by `step` between `min` and `max`: a minus button, the value, a plus
button. `text` writes the value as words ("3 Portionen"). It fits a section head's action or a
row's end.

<!-- example: stepper/basic -->

## When to use

- A small count that changes by one or a few: portions of a recipe, people, nights, copies.
- A number beside a row or in a section head, where a field would be too heavy.

## When not to use

- A value on a wide range (0 to 100 %, an amount): `Slider` (it has its own −/+ with `stepper`) or a `Field` with `inputMode="decimal"`.
- An amount of money or any number with decimals typed by hand: `Field`.
- One of a few named values (klein, mittel, gross): `Segment` or `ChipRow single`.

<!-- example: stepper/in-row -->

## Rules

- MUST `stepper.bounds` Set `min` and `max` the data allows; the module turns the button off at each end, so a person cannot step out of range.
- MUST `stepper.button-names` `less` and `more` name the change with the unit ("Eine Portion weniger", "Eine Portion mehr"), never "Minus" and "Plus".
- MUST `stepper.label` `label` names the whole control ("Portionen"); it is the group's spoken name.
- SHOULD `stepper.text` Use `text` to write the value with its unit ("3 Portionen", "2 Nächte") when the number alone is unclear.
- SHOULD `stepper.instant` A step takes effect at once (the recipe scales); no Save button for a stepper.
- NEVER `stepper.typing` No stepper for values a person would rather type (a year, a postcode, an amount): use `Field`.

## Do and don't

::: do stepper/do-text
The value with its unit, the buttons named by what they change.
:::

::: dont stepper/dont-wide
A stepper for an amount: reaching 1’240 takes hundreds of taps. Use a field.
:::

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
