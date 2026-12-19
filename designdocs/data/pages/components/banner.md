# Banner

> A standing notice in the page about a state that lasts, with an icon by tone and an optional action.

Source: https://platform-upstream.github.io/app-foundation/components/banner/

Status: Stable · since v1.23.0 · last changed v1.23.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Banner } from './foundation/Design.js';
```

A `Banner` says something about the page that stays true while the person is on it: offline, an
account no longer connected, data from an earlier time. It is a quiet surface with a hairline, an
icon, the text and an optional action at the end. It stays until the state changes.

**Example: Tones.** neutral and accent inform, warning and positive report a state, negative is an alert (role alert). The icon follows the tone unless icon is given.

```tsx
import { Banner } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner>Die Daten stammen vom 12. März, 08:14.</Banner>
      <Banner tone="accent">Neue Kategorien für Energie sind da.</Banner>
      <Banner tone="positive">Alle Belege für Projekt Nord sind abgelegt.</Banner>
      <Banner tone="warning">Offline. Änderungen werden gesendet, sobald die Verbindung zurück ist.</Banner>
      <Banner tone="negative">Das Konto Acme ist nicht mehr verbunden.</Banner>
    </div>
  );
}
```

## When to use

- A state of the page or its data: offline, stale data, a broken connection, a missing setting.
- A hint that applies to the whole form or list below it, as long as it holds.
- A failure that blocks the page's main use: `tone="negative"`, with the action that fixes it.

## When not to use

- A report of an action that just happened: `toast()`.
- The state of one entry: `Status` in the row or the detail head.
- An empty list: `EmptyState`.
- An explanation of a term: `InfoTip`.
- An error of one field: the field's `error`.

**Example: With an action.** One TextAction at the end that resolves the state.

```tsx
import { useState } from 'react';
import { Banner, TextAction } from './foundation/Design.js';

export default function Example() {
  const [linked, setLinked] = useState(false);
  return linked
    ? <Banner tone="positive">Das Konto Acme ist wieder verbunden.</Banner>
    : <Banner tone="negative" action={<TextAction onClick={() => setLinked(true)}>Verbinden</TextAction>}>Das Konto Acme ist nicht mehr verbunden. Buchungen ab 3. März fehlen.</Banner>;
}
```

## Rules

- MUST `banner.lasting` A banner shows a state that lasts; it goes when the state ends, not after a time.
- MUST `banner.tone` `negative` only for a failure that needs action (it is announced at once as an alert); a plain notice is `neutral` or `accent`.
- SHOULD `banner.one` At most one banner per page or section; two states at once are one banner with the more urgent tone.
- SHOULD `banner.action` At most one action, a `TextAction` in `action`, that resolves the state ("Verbinden", "Erneut versuchen").
- SHOULD `banner.place` The banner stands above what it concerns: on top of the page, or above the list or form.
- NEVER `banner.toast` No banner for "Gespeichert" or "Gesendet": that is a `toast()`.

## Do and don't

**Do:** The banner tells a state that holds for the list below it.

```tsx
import { Banner, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <Banner tone="warning">Offline. Die Liste zeigt den Stand von 08:14.</Banner>
      <Group>
        <Row title="Stromrechnung März" value="CHF 1’240.50" />
        <Row title="Offerte Acme" value="CHF 380.00" />
      </Group>
    </div>
  );
}
```

**Don't:** Banners as reports pile up and stay after the moment has passed.

```tsx
import { Banner, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <Banner tone="positive">Gespeichert.</Banner>
      <Banner tone="positive">Rechnung gesendet.</Banner>
      <Group>
        <Row title="Stromrechnung März" value="CHF 1’240.50" />
      </Group>
    </div>
  );
}
```

## Accessibility

- `tone="negative"` renders `role="alert"` (announced at once); every other tone `role="status"` (polite).
- The icon is decoration; the text carries the meaning, never the colour alone.
- Mount the banner when the state starts, so the live region announces it; do not mount a negative banner with the page when nothing new happened.
- The app gives: the text and, with `action`, a control with words.

## Content

- First the state, then the consequence: "Offline. Änderungen werden gesendet, sobald die Verbindung zurück ist."
- One or two short sentences, no title.
- The action is a verb that fixes the state: "Verbinden", "Erneut versuchen", "Einrichten".

## Anatomy and tokens

Marked on the example Tones. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Container: The tinted box in the tone of the message | `.ds-banner` | `gap`: `--ds-space-12`, `padding`: `--ds-space-12`, `padding`: `--ds-space-16`, `border`: `--ds-border-hair`, `border`: `--ds-color-line`, `border-radius`: `--ds-radius-surface`, `background`: `--ds-color-bg-surface`, `font-size`: `--ds-type-14`, `line-height`: `--ds-leading-14` |
| 2 | Icon: The tone's icon | `.ds-banner__icon` | `width`: `--ds-icon-md`, `height`: `--ds-icon-md`, `margin-top`: `--ds-space-2`, `color`: `--ds-color-text-muted` |
| 3 | Text: What happened and what to do | `.ds-banner__text` | `padding-block`: `--ds-space-2` |

## Props

### Banner

A standing notice in the page (not a toast): a quiet surface with a hairline, an icon, the text and an optional action at the end. `negative` is an alert, the others a status.

German search terms: Hinweis, Meldung, Warnung, Fehler, Info, Mitteilung, Störung, anzeigen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `tone` | `'neutral' \| 'accent' \| 'warning' \| 'negative' \| 'positive'` | `'neutral'` |  |
| `icon` | `IconLike` |  |  |
| `action` | `ReactNode` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.23.0: New building blocks (each replaces an app's own; delete the app's version when it moves): - `Select` (native `<select>` in the field frame, same height as `Field`, the module's chevron, the system picker; `hideLabel`, `bare` for a filter row or table head) and the class `.ds-input` for a free `<input>`/`<select>` outside `.ds-field` (same frame, focus, error and iOS date rules). Replaces own `Select`/`NativeSelect` wrappers and field classes. `SelectField` + `ListSheet` stays for many or rich options. - `ChoiceCards` (a choice with pictures: radio group of tiles in 2 to 4 `columns`, arrow keys, chosen tile tinted with a check; `art` is an image, an emoji, an `IconChip` or a swatch; `ratio` for the picture). Replaces own choice tiles (symbols, colours, formats). - `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single` (radio group; `Chip selected` becomes `aria-checked`). Chip and tab rows bleed to the window edge only inside `.ds-content`; on a stage, in a sheet or a box they stay in their parent (an app's negative-margin fix goes). - `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a standing notice in the page; `negative` is an alert. Footer content on the column's edges: wrap it in `<div className="ds-footcol">` (the width and centring of `.ds-content`). - `IconButton` (44 target, 36 visible, `size="sm"` 32, `tone`, `pressed`, `filled`, `label` required) and `CloseButton` (filled ×); `Sheet` uses `CloseButton`. Replaces `HeadButton` at row ends and raw `ds-sheet__close` buttons outside a sheet.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Toasts](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [EmptyState](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [InfoTip](https://platform-upstream.github.io/app-foundation/components/info-tip.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
