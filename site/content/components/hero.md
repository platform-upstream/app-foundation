---
title: Hero
group: Figures
summary: The head of a detail page or a split's detail, with over-line, title, figure, state and date, jumps and the detail's actions.
blurb: The head of a detail page.
components: [Hero, HeadingLevel]
classes: [.ds-hero, .ds-hero__over, .ds-hero__title, .ds-hero__value, .ds-hero__line, .ds-hero__sub, .ds-hero__tags, .ds-hero__jumps, .ds-hero__actions]
related: [components/key-value, components/status, components/amount, components/button, components/page-layout]
---

`Hero` heads a detail: what kind of thing it is (`over`), its name (`title`, the page's `<h1>`),
its figure (`value`), one line of when (`sub`), its state (`tags`), links into its parts (`jumps`) and the
detail's buttons (`actions`, on the right of the title in the head's control height).
The head stays low, so the content starts high on a phone: `tags` and a `sub` of plain words share
one line, under the `value` where there is one.
Where a page is shown inside another (a preview, a page in a dialog), `HeadingLevel level={2}` or
`{3}` around it makes the titles of `Hero` and `LargeTitle` an `<h2>`/`<h3>`; the look stays.

<!-- example: hero/detail -->

## When to use

- The top of a pushed detail page (a bill, a task, an account) and of the detail pane in a `SplitView`.
- A balance, a sum or a total as the main fact: `value` with an `Amount`.
- The state of the thing: `tags` with a `Status pill` (or a `Stamp` for a stamp-like mark).
- Links to sections of a long detail: `jumps` with `TextAction`s.

## When not to use

- The title of a list or overview page: `LargeTitle` or `PageHead`.
- A heading over a box inside the page: `SectionHead`.
- Several key figures: a `StatBand` under the hero.

<!-- example: hero/account -->

## Rules

- MUST `hero.one-per-page` One `Hero` per detail; it holds the page's only `<h1>`.
- MUST `hero.focus` After navigating to a detail, move the focus to the title: pass `titleRef` and call `titleRef.current?.focus()` (the title has `tabIndex={-1}`).
- MUST `hero.actions-primary` At most one `primary` button in `actions`; the others secondary.
- SHOULD `hero.over` `over` says the kind and the source ("Rechnung · Energie Nord"), with a small `IconChip size="sm"` where the list showed one.
- SHOULD `hero.state-tags` The state goes in `tags` as a `Status pill`, never into the title.
- SHOULD `hero.value` The one figure of the detail goes in `value`, not in the title and not in a `StatBand` of one.
- SHOULD `hero.phone-actions` On a phone, put the actions in an `ActionBar phoneOnly` in the page footer and keep `actions` for the desk breakpoint.
- NEVER `hero.long-sub` No paragraph in `sub`: one line; longer text goes into the body.

## Do and don't

::: do hero/do-state-pill
The state is a pill in `tags`: coloured, short, apart from the name.
:::

::: dont hero/dont-state-in-title
The state in the title: the name gets longer and the urgency has no colour.
:::

## Accessibility

- `Hero` is a `<header>`; the title is an `<h1>` with `tabIndex={-1}`, so it can take the focus after navigation without being in the tab order.
- Icons in `over` and a `Status` icon are decorative; their words carry the meaning.
- `actions` and `jumps` keep the reading order: title first, then the buttons.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the jumps and the actions |
| Enter, Space | Presses an action or follows a jump |

## Content

- `over`: kind and source, parted by " · ".
- `title`: the thing's name as in the list row, sentence case, no full stop.
- `sub`: when, starting lower case ("fällig am 4. Januar").
- Status pill: one or two words ("offen", "2 Tage").
