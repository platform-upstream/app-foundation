---
title: Segment
group: Selection
summary: Two to seven options side by side with a sliding thumb, for a view, a period or a short answer; ViewSwitch is a segment on a phone and text tabs beside the sidebar.
components: [Segment, ViewSwitch]
classes: [.ds-segment]
related: [components/tabs, components/chips, components/choice-cards, components/select, components/stage, patterns/navigation]
---

A `Segment` shows a few options in one track; the chosen one sits on a thumb that slides to the
next. It switches at once, inside the page. `ViewSwitch` picks the form by the breakpoint: a
segment on a phone and an upright tablet, text `Tabs` from the desk breakpoint.

<!-- example: segment/basic -->

## When to use

- Two to five short options that are all visible: a period (Woche, Monat, Jahr), a mode (Hell, Dunkel, System), a short answer (Ja, Nein).
- A figure's period beside its label: `inline` (control height `--ds-control-sm`, as wide as its words).
- A section head's switch: `small`.
- Up to seven options: `wide` (tighter, almost edge to edge below 360).
- A control on a picture, a map or a canvas: `floating`; with icons over the words: `stacked`.
- Views of one page that should be a segment on a phone and tabs on a desktop: `ViewSwitch`.

## When not to use

- More than seven options, or long labels: `Select`, `SelectField` or `ChipRow single`.
- Several options on at once: `ChipRow` with `Chip selected`.
- Views with counts, or many views on a phone: `Tabs` (they scroll sideways).
- An on/off setting: `Row toggle` or `SwitchButton`.
- Navigation between pages: `TabBar` or `Sidebar` (shell).

<!-- example: segment/variants -->

## Rules

- MUST `segment.instant` A segment changes the view at once inside the page; it starts no page transition and nothing is saved behind a confirm.
- MUST `segment.label` Every segment has a `label` that names the choice ("Zeitraum"); it is the group's spoken name.
- MUST `segment.count` A number goes in the option's `count` (muted), never in the label ("Alle" with `count: 2`, not "Alle (2)").
- SHOULD `segment.few` Two to five options; `wide` for six or seven; more go into a select or chips.
- SHOULD `segment.no-wrapper` On a phone a plain segment fills its row; do not put it in a wrapper that sizes it to its content.
- SHOULD `segment.view-switch` Views of a page that are tabs on a desktop use `ViewSwitch`, not a `useBreakpoint` switch of your own.
- SHOULD `segment.open-question` A yes/no question still open starts with `value={null}` (no thumb), not with a guessed answer.
- NEVER `segment.own` No own segmented control of buttons or radios: `Segment`.

## Do and don't

::: do segment/do-count
The number in `count`: muted, regular weight, part of the option's name.
:::

::: dont segment/dont-count-label
The number in the label: it competes with the word and changes the option's width.
:::

<!-- example: segment/view-switch -->

## Accessibility

- A `role="group"` named by `label`; each option is a `<button aria-pressed>`, so the chosen one is announced as pressed.
- `disabled` on the segment shows the choice but blocks a change (`aria-disabled` and disabled buttons), for example while a change is saved; an option's `disabled` greys out that one.
- Options keep the 44 target, also `small`.
- `floating` keeps 4.5:1 for the words on light, dark and colourful pictures.
- `ViewSwitch` passes `label`, `idBase`, `href` and `link` to `Tabs`; with `Tabs` the app renders the panel (`role="tabpanel"`). In its segment form the items' `count` is not shown.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves from option to option |
| Enter, Space | Chooses the focused option |

## Content

- One or two words per option, sentence case, about the same length.
- The `label` is a noun for the choice: "Zeitraum", "Ansicht", "Zuständig".
- Order by sequence (Woche, Monat, Jahr) or by use, the most used first.
