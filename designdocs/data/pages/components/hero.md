# Hero

> The head of a detail page or a split's detail, with over-line, title, figure, state and date, jumps and the detail's actions.

Source: https://platform-upstream.github.io/app-foundation/components/hero/

Status: Stable · since v1.23.0 · last changed v1.50.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Hero, HeadingLevel } from './foundation/Design.js';
```

`Hero` heads a detail: what kind of thing it is (`over`), its name (`title`, the page's `<h1>`),
its figure (`value`), one line of when (`sub`), its state (`tags`), links into its parts (`jumps`) and the
detail's buttons (`actions`, on the right of the title in the head's control height).
The head stays low, so the content starts high on a phone: `tags` and a `sub` of plain words share
one line, under the `value` where there is one.
Where a page is shown inside another (a preview, a page in a dialog), `HeadingLevel level={2}` or
`{3}` around it makes the titles of `Hero` and `LargeTitle` an `<h2>`/`<h3>`; the look stays.

**Example: The head of a detail.** Over-line with its kind, title, the state and the date on one line, and the detail's actions.

```tsx
import { Button, Hero, IconChip, Status } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <Hero
      over={<><IconChip icon="receipt" color={3} size="sm" /> Rechnung · Energie Nord</>}
      title="Stromrechnung Dezember"
      sub="fällig am 4. Januar"
      tags={<Status pill tone="accent">offen</Status>}
      actions={<><Button icon="share" onClick={() => toast('Geteilt')}>Teilen</Button><Button variant="primary" icon="check" onClick={() => toast('Bezahlt')}>Bezahlt</Button></>}
    />
  );
}
```

## When to use

- The top of a pushed detail page (a bill, a task, an account) and of the detail pane in a `SplitView`.
- A balance, a sum or a total as the main fact: `value` with an `Amount`.
- The state of the thing: `tags` with a `Status pill` (or a `Stamp` for a stamp-like mark).
- Links to sections of a long detail: `jumps` with `TextAction`s.

## When not to use

- The title of a list or overview page: `LargeTitle` or `PageHead`.
- A heading over a box inside the page: `SectionHead`.
- Several key figures: a `StatBand` under the hero.

**Example: An account with its balance and jumps.** The balance in value, its date under it, jumps as text actions under the head, the course as a Spark after it.

```tsx
import { Amount, Hero, Spark, TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <div>
      <Hero
        over="Beispielbank · Privatkonto"
        title="Privatkonto"
        value={<Amount value={8240.1} unit="CHF" />}
        sub="Stand heute, 08:12"
        jumps={<><TextAction onClick={() => toast('Buchungen')}>Buchungen</TextAction><TextAction onClick={() => toast('Daueraufträge')}>Daueraufträge</TextAction></>}
      />
      <Spark values={[8, 7.6, 8.1, 7.9, 8.4, 8.2, 8.9, 8.24]} area label="Saldo 8 Wochen, zuletzt CHF 8’240" />
    </div>
  );
}
```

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

**Do:** The state is a pill in `tags`: coloured, short, apart from the name.

```tsx
import { Hero, Status } from './foundation/Design.js';

export default function Example() {
  return <Hero over="Aufgabe · Projekt Nord" title="Steuererklärung abgeben" sub="Frist Freitag, 12. März" tags={<Status pill tone="warning" icon="clock">2 Tage</Status>} />;
}
```

**Don't:** The state in the title: the name gets longer and the urgency has no colour.

```tsx
import { Hero } from './foundation/Design.js';

export default function Example() {
  return <Hero over="Aufgabe · Projekt Nord" title="Steuererklärung abgeben (noch 2 Tage!)" sub="Frist Freitag, 12. März" />;
}
```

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

## Props

### Hero

The head of a detail: over-line, title (it takes the focus after navigation), `value` (its figure), sub-line, tags, jumps (links under it) and `actions` (the detail's buttons, on the right of the head in the head's control height; a split's detail has no page head of its own).

German search terms: Kopf, Kopfbereich, Detailseite, Titel, Überschrift.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The detail's name, the page heading (h1 under the nearest HeadingLevel). |
| `over` | `ReactNode` |  | A muted line above the title (the kind or the parent: "Rechnung", "Konto"). |
| `sub` | `ReactNode` |  | The line under the title (often a hero Amount, or a date). |
| `value` | `ReactNode` |  | The detail's figure, 28 high under the title (an `Amount size` is not needed: the invoice's sum, the balance). With it, `sub` and `tags` stand on one line under the figure. |
| `tags` | `ReactNode` |  | Marks (Status, Stamp, chips): on one line with a `sub` of plain words, else a row under it. |
| `jumps` | `ReactNode` |  | Links to the detail's parts or related pages, under the tags. |
| `actions` | `ReactNode` |  | The detail's buttons, right of the head in the head's control height. |
| `titleRef` | `RefObject<HTMLHeadingElement \| null>` |  | A ref to the title (focus it after navigation; useLargeTitle collapses the top bar by it). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### HeadingLevel

The level of the page titles inside (Hero, LargeTitle): h1 by default. Where a page is shown inside another one (a preview in documentation, a page in a dialog), level 2 or 3 keeps one h1 per document; the look stays the same.

German search terms: Überschrift, Ebene, h1, h2, Vorschau, Gliederung.

| Prop | Type | Default | Description |
|---|---|---|---|
| `level` (required) | `1 \| 2 \| 3 \| 4` |  | The heading level of the page titles inside: 1 to 4. |
| `children` | `ReactNode` |  | The page or preview. |

## Changes

- v1.50.0: A word longer than its column breaks inside it in `Hero`, `SectionHead`, `SuggestCard` and `EmptyState`; a wrapping chip is cut with an ellipsis.
- v1.49.0: `Hero`: less room between its lines and under it; `tags` and a plain `sub` share one line.
- v1.49.0: `Hero value` (the page's figure, 28), `Row done` (`true` or `'strike'`), `Table foot`, `Icon size` (sm, md, lg, xl), `ListSheet` typed by its options.
- v1.33.0: New `HeadingLevel level={2|3|4}`: `Hero` and `LargeTitle` inside render `<h2>`… instead of `<h1>` (a page shown inside another page); the look stays.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Key-value](https://platform-upstream.github.io/app-foundation/components/key-value.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
