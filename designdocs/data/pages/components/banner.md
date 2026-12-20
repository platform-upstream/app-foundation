# Banner

> A standing notice in the page about a state that lasts, with an icon by tone and an optional action.

Source: https://platform-upstream.github.io/app-foundation/components/banner/

Status: Stable · since v1.23.0 · last changed v1.36.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Banner } from './foundation/Design.js';
```

A `Banner` says something about the page that stays true while the person is on it: offline, an
account no longer connected, data from an earlier time. It is a quiet surface with a hairline, an
icon, the text and an optional action at the end. It stays until the state changes.

**Example: Tones.** neutral and accent inform, warning and positive report a state, negative is an alert (role alert). The icon follows the tone unless icon is given; action puts one TextAction at the end.

```tsx
import { Banner, TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner>Die Daten stammen vom 12. März, 08:14.</Banner>
      <Banner tone="accent">Neue Kategorien für Energie sind da.</Banner>
      <Banner tone="positive">Alle Belege für Projekt Nord sind abgelegt.</Banner>
      <Banner tone="warning">Offline. Änderungen werden gesendet, sobald die Verbindung zurück ist.</Banner>
      <Banner tone="negative" action={<TextAction onClick={() => toast('Verbinden')}>Verbinden</TextAction>}>Das Konto Acme ist nicht mehr verbunden.</Banner>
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
    : <Banner tone="negative" action={<TextAction onClick={() => setLinked(true)}>Verbinden</TextAction>}>Das Konto Acme ist nicht mehr verbunden. Buchungen ab 3. März fehlen.</Banner>;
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
| `children` (required) | `ReactNode` |  | The notice, a sentence or two. |
| `tone` | `'neutral' \| 'accent' \| 'warning' \| 'negative' \| 'positive'` | `'neutral'` | The colour and role: negative is an alert (role alert), the others a status (default neutral). |
| `icon` | `IconLike` |  | The icon; default alert for negative and warning, check for positive, info otherwise. |
| `action` | `ReactNode` |  | One control at the end (a TextAction: retry, open). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.36.0: `Banner`: with an action, the action moves under the text (aligned with the text) once the text would get narrower than `--ds-banner-text-min` (new token, 200 px).
- v1.23.0: `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a standing notice in the page; `negative` is an alert.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Toast](https://platform-upstream.github.io/app-foundation/components/toast.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [Info tip](https://platform-upstream.github.io/app-foundation/components/info-tip.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
