---
title: Info tip
group: Overlays
summary: A small i button that opens a short explanation in a popover, instead of a sentence on the page.
blurb: A short explanation behind an i button.
components: [InfoTip]
classes: [.ds-infotip, .ds-popover]
related: [components/section-head, components/sheet, components/field, components/context-menu]
---

An `InfoTip` keeps a page calm: a term or a figure gets its explanation behind an i button, not
as a paragraph under it. The note opens at the button, stays inside the window and closes on a
second tap, Escape or a tap outside.

<!-- example: info-tip/section-head -->

## When to use

- A section head or a figure whose meaning is not obvious ("Verfügbar", "Wiederholen"): `SectionHead info` or beside the figure.
- A rule behind a value that most people know and some look up.

## When not to use

- Help the person needs to fill in a field: the field's `help` text, visible.
- A warning or a state of the page: `Banner`.
- An explanation longer than about two sentences, or with a link or a list: a `Sheet` without a foot.
- Actions: `ContextMenu`; an InfoTip holds text only.

<!-- example: info-tip/inline -->

## Rules

- MUST `info-tip.label` `label` is a question or a name that says what the tip explains ("Was heisst Wiederholen?"); it is the button's accessible name.
- MUST `info-tip.optional` The page works without opening the tip: nothing needed to finish a task lives only in it.
- SHOULD `info-tip.short` One or two sentences; `title` repeats the term when the tip stands away from it.
- SHOULD `info-tip.place` In a section head through `SectionHead info`, so it sits on the title line at the head's height.
- NEVER `info-tip.actions` No buttons, links or fields inside the tip.
- NEVER `info-tip.many` Not more than one tip per section head, and not one on every row of a list.

## Do and don't

::: do info-tip/do-help
The field's help says what to enter, visible under it.
:::

::: dont info-tip/dont-hidden-help
The same instruction behind an i: most people never open it and enter the wrong number.
:::

## Accessibility

- The trigger is a native button with `aria-label={label}`, `aria-expanded` and `aria-controls`.
- The note is a `popover="auto"` with `role="note"`; it is next in the reading order after the button.
- The button is 44 high on touch through its hit area.
- The app gives: `label` (the name of the button), the text, and `title` where the note stands away from its term.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the i button |
| Enter, Space | Opens or closes the note |
| Escape | Closes the note |

## Content

- Answer the question in `label` in the first sentence: "Kontostand minus geplante Zahlungen bis Monatsende."
- No "Hier siehst du …" or "Diese Zahl zeigt …"; start with the fact.
- Use the words of the page: the term in `title` is the one on the page.
