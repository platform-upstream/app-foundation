# Text action

> A text button in the brand colour, or a link with href, for section heads, action lines under rows, banners and running text.

Source: https://platform-upstream.github.io/app-foundation/components/text-action/

Status: Stable · since v1.23.0 · last changed v1.24.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { TextAction } from './foundation/Design.js';
```

A `TextAction` is a button that is only words in the brand colour, 44 high to touch. With `href`
it renders a link (`external` opens a new tab and adds a small arrow). It is the quiet action of a
section head, an action line under a row and a banner.

**Example: Plain, with icon, muted and external.** Brand colour by default; muted for the less important one; href with external opens a new tab with an arrow.

```tsx
import { TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <TextAction onClick={() => toast('Alle Rechnungen')}>Alle</TextAction>
      <TextAction icon="check" onClick={() => toast('Alle gelesen')}>Alle gelesen</TextAction>
      <TextAction muted onClick={() => toast('Später')}>Später</TextAction>
      <TextAction href="https://example.org" external>Anleitung</TextAction>
    </div>
  );
}
```

## When to use

- The action of a section head: "Alle", "Vergleichen" (`SectionHead action`).
- An action line under a list row: `Row actions` with `TextAction inline`, the less important one `muted`.
- The action of a `Banner`.
- A link that leaves the app: `href` with `external`.
- A long value that is also a link (an address, a file name): `wrap`, so it wraps at its spaces and keeps the 44 target.

## When not to use

- The main action of a form, a sheet or a page: `Button variant="primary"`.
- An action that needs to stand out as a button among buttons: `Button` (`secondary` or `quiet`).
- A second action on a tinted tile (`SuggestCard`): `Button variant="text"`.
- An icon without words: `IconButton` with a `label`.
- A whole row that opens something: `Row href` or `Row onClick`.

**Example: Action line under a row.** Row actions take inline text actions; the second one is muted.

```tsx
import { Amount, Group, Row, TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <Group>
      <Row
        title="Stromrechnung"
        subtitle="fällig in 3 Tagen"
        value={<Amount value={-142.3} unit="CHF" />}
        actions={<><TextAction inline onClick={() => toast('Als bezahlt markiert')}>Bezahlt</TextAction><TextAction inline muted onClick={() => toast('Verschoben')}>Später</TextAction></>}
      />
    </Group>
  );
}
```

## Rules

- MUST `text-action.verb` The words say what happens or where it goes ("Alle", "Vergleichen", "Als bezahlt markieren"), never "Hier" or "Mehr erfahren".
- MUST `text-action.href` A text action that only moves to another place has an `href` (a link), not an `onClick` that navigates.
- MUST `text-action.external` A link to another site sets `external`: it opens a new tab with `noopener` and shows the arrow.
- SHOULD `text-action.muted` In an action line, the less important action is `muted`; at most one action per line keeps the brand colour.
- SHOULD `text-action.line-only` An action line under a row holds text actions only, never buttons mixed in.
- NEVER `text-action.main` A text action is never the only way to the main action of a form or sheet.
- NEVER `text-action.own-gap` No own margin or gap between text actions: in a row they stand 16 apart text to text (audit `ds-action-gap`).

## Do and don't

**Do:** The section head's action is a text action that says where it goes.

```tsx
import { Group, Row, SectionHead, TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Nächste Zahlungen" count={2} action={<TextAction onClick={() => toast('Verträge')}>Verträge</TextAction>} />
      <Group>
        <Row title="Stromrechnung" subtitle="4. Jan." />
        <Row title="Versicherung" subtitle="1. Feb." />
      </Group>
    </div>
  );
}
```

**Don't:** A button in a section head weighs more than the box under it; the module draws a filled one as secondary anyway.

```tsx
import { Button, Group, Row, SectionHead } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Nächste Zahlungen" count={2} action={<Button variant="primary" size="compact">Verträge</Button>} />
      <Group>
        <Row title="Stromrechnung" subtitle="4. Jan." />
        <Row title="Versicherung" subtitle="1. Feb." />
      </Group>
    </div>
  );
}
```

## Accessibility

- Without `href` it renders a native `<button type="button">`; with `href` an `<a>`. Choose by what it does: a link moves, a button acts.
- It takes a button's attributes (`disabled`, `type="submit"`, `form`, `aria-*`) and a ref, for example as the anchor of a menu or sheet.
- `external` sets `target="_blank"` and `rel="noopener noreferrer"`; the arrow is decoration. Say the target in the words when it is not obvious.
- The target is at least 44 high; `wrap` keeps it while the words wrap.
- `muted` text keeps AA contrast; never lighten it further.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the text action |
| Enter | Presses the button or follows the link |
| Space | Presses the button (not on a link) |

## Content

- One to three words, sentence case, no full stop: "Alle", "Vergleichen", "Später".
- A verb for an action ("Bezahlt markieren"), a noun for a place ("Verträge", "Alle").
- No arrows or "›" in the words; `external` adds its own arrow.

## Props

### TextAction

A text button in the brand colour (a link with `href`). Takes a button's attributes (disabled, type="submit", form, aria-*) and a ref (an anchor for a sheet or a menu): any element ref (`useRef<HTMLButtonElement>()` too).

German search terms: Textknopf, Link, Verweis, mehr anzeigen, alle anzeigen, Aktion.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `icon` | `IconLike` |  |  |
| `muted` | `boolean` |  |  |
| `inline` | `boolean` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `href` | `string` |  |  |
| `wrap` | `boolean` |  | Long words (an address, a file name) wrap at their spaces instead of shortening; the target stays 44 high (in a KeyValue value it wraps by itself). |
| `external` | `boolean` |  | With `href`: opens in a new tab (target=_blank, rel=noopener noreferrer) with a small arrow after the words. |
| `target` | `string` |  |  |
| `rel` | `string` |  |  |

Also takes the native <button> attributes.

## Changes

- v1.24.0: `Segment options[].icon` (F27, an icon over the word with `stacked`), `TextAction wrap`, `KeyValue dense` (F25).
- v1.24.0: haus: knob buttons and `.ds-switch` markup → `SwitchButton`; `.detail`, `.cab-panel`, `.h3d-float` → `Stage`, `StageControls`, `Inspector`, `Segment floating`; own `StatBand`, `TextAction` and `KeyValue` overrides → `StatBand inline`, `TextAction wrap`, `KeyValue dense`.
- v1.23.0: `TextAction` takes a button's attributes and a ref (`disabled`, `type="submit"`, `form`, an anchor for a sheet); raw `<button class="ds-textaction">` can go. Row actions start every wrapped line at the text edge and keep their targets apart; a `ButtonRow` with a main button and a text action keeps the button's words.
- v1.23.0: `TextAction` forwards its ref (`HTMLElement`: the button or the link).
- v1.23.0: Section heads, nearness: everything in a head is centred on the title line, and a head is `--ds-section-head` high whatever it holds (a `TextAction` with an icon made it 41, a fold or a sum in a display face 39–44). `--ds-section-to-group` is now the visible air from the title's text to its own box, 8 (was a 12 margin under a 36 head, about 28 visible, so a head read as the box above's); a head with a compact button keeps at least `--ds-section-action-air` (4) from button to box. New token `--ds-section-line` (the title line; `SectionHead large` sets 22). Heads inside the box (`--brand-head: inside`) are one height, `--ds-section-head` + 8. An app's own bridge (Finance `.fin-accounts`: `--ds-section-to-group: 0`, centred head and fold) goes. New audit rule `ds-section-proximity`: title to its box more than 12, the box above less than 20 or less than twice that, or a one-line head taller than `--ds-section-head`. `ds-head-actions` now also checks a section head's action on the title's line (±2). The head's end no longer squeezes the title: when it does not fit beside the title's longest word it moves under the title, right-aligned (it used to shrink the title into a column of broken words at 320).
- v1.23.0: Small additions: `Row subtitleWrap` (the subtitle wraps up to `--ds-row-subtitle-lines`, 3, instead of shortening; replaces an app's own `white-space: normal` on `.ds-row__subtitle`); `Row external` and `TextAction external` (with `href`: a new tab, `rel="noopener noreferrer"`, an arrow at the end; `TextAction` also takes `target` and `rel`), replacing a raw `<a className="ds-textaction" target="_blank">` or a `link` callback that only added `target`; `Segment disabled` (the choice shows, not changeable) and `options[].disabled`, `options[].testId`; `.ds-stack > *` has `min-width: 0` (an app's own rule for it goes).
- v1.23.0: Patterns without a new block (docs/design-language.md, "Patterns"): - A sheet section and a repeatable group: `SectionHead` (with an `IconButton` "remove" as `action`) + `FieldRow` + `ButtonRow` with a `TextAction` "add"; sections in a sheet body separated by the section gap, no card in a card. - A panel with a head: `SectionHead count action` + `Group`; a row with a figure: `Row value meta`. - `Row check` is a task (struck through when checked), `Row toggle` an option; `Row swipe` with `start`/`end` actions exists. - Token traps: `--ds-size-full` is the pill radius 999px (write `100%` for a full width); `--ds-leading-N` is the line height for type size N; `--ds-stroke-*` are unitless SVG stroke widths (lengths are `--ds-border-*`/`--ds-size-*`); `--ds-duration-instant` is 1 ms, a press state needs `transition: none`. - Spacing between blocks comes from the module's sibling margins; an app wrapper with its own `margin-top` or `display: flex; gap` doubles it. - Segment widths: without a modifier the phone sizes options by their words; `small` and `inline` options are equally wide. - `import './x.css'` from JS cannot take `layer()`: wrap the file itself in `@layer legacy { … }`. `ButtonLink` is the link that looks like a button. Own field classes lack the iOS date rule: use `.ds-input`. An app without view transitions needs nothing; fade only the content. A plain-JS app first moves to React on the template (the blocks are React).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Icon button](https://platform-upstream.github.io/app-foundation/components/icon-button.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
