# List

> A Group is one calm box of rows; a Row is an entry with a lead, title, subtitle and value that opens, checks, toggles or chooses.

Source: https://platform-upstream.github.io/app-foundation/components/list/

Status: Stable · since v1.23.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Group, Row } from './foundation/Design.js';
```

Most screens are lists: bookings, documents, tasks, settings. A `Group` is the box (a `<ul>`),
each `Row` renders its `<li>`. A row has one text edge, a lead in the 44 column, a value at the
end, and one way to act: open (`href`, `onClick`), check, toggle, choose or select.

**Example: Rows in a group.** A lead in the 44 column, a subtitle (an array joins with " · "), a value with its meta, and the show-all row with more.

```tsx
import { Amount, Group, IconChip, Row } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row
        title="Stromrechnung Dezember"
        subtitle={['Energie Nord', 'fällig 4. Jan.']}
        lead={<IconChip icon="zap" color={3} />}
        value={<Amount value={-142.3} unit="CHF" />}
        meta="in 3 Tagen"
        metaTone="warning"
        onClick={() => toast('Stromrechnung')}
      />
      <Row
        title="Internet und Telefon"
        subtitle={['Acme Telecom', 'monatlich']}
        lead={<IconChip icon="tv" color={5} />}
        value={<Amount value={-59.9} unit="CHF" />}
        meta="12. Jan."
        onClick={() => toast('Internet')}
      />
      <Row
        title="Gutschrift Nebenkosten"
        subtitle="Projekt Nord"
        lead={<IconChip icon="receipt" color={1} />}
        value={<Amount value={64.2} unit="CHF" tone="positive" signed />}
        meta="gestern"
        onClick={() => toast('Gutschrift')}
      />
      <Row title="Alle 24 Rechnungen" more onClick={() => toast('Alle Rechnungen')} />
    </Group>
  );
}
```

## When to use

- A list of things the person opens: `Row href` (or `link` for the app's router) or `Row onClick`.
- A task that gets done: `Row check` (the title is struck through when checked); a task whose row also opens: `checkButton`.
- An option that is on or off: `Row toggle` (a switch at the end).
- One choice among a few: `Group choice` with a `Row option` per value.
- Several picks from a list: `Row select`.
- Bookings: `Row metaLine` with `middle` for the purpose from 744 on, `unread` for new ones.

## When not to use

- Label and value facts of one thing (IBAN, due date, owner): `KeyValue`.
- Many columns to compare on a wide screen: `Table`; a phone shows the same data as rows.
- Pictures with a title under them (albums, people): `MediaTile` in a `Shelf` or `TileGrid`.
- Choices with pictures or a large tap area: `ChoiceCards`; two to four views of one page: `Segment`.
- A box that opens in place to show more text: `Disclosure`.

**Example: Check and toggle rows.** check is a task (the title is struck through when done); toggle switches an option on or off. The whole row is the target.

```tsx
import { useState } from 'react';
import { Group, Row } from './foundation/Design.js';

export default function Example() {
  const [done, setDone] = useState({ beleg: true, frist: false });
  const [remind, setRemind] = useState(true);
  const [file, setFile] = useState(false);
  return (
    <div className="ds-stack">
      <Group label="Aufgaben">
        <Row title="Beleg hochladen" subtitle="Stromrechnung Dezember" check={{ checked: done.beleg, onChange: (c) => setDone((d) => ({ ...d, beleg: c })) }} />
        <Row title="Frist eintragen" subtitle="bis 31. März" check={{ checked: done.frist, onChange: (c) => setDone((d) => ({ ...d, frist: c })) }} />
      </Group>
      <Group label="Optionen">
        <Row title="Vor Fälligkeit erinnern" subtitle="3 Tage vorher" toggle={{ checked: remind, onChange: setRemind }} />
        <Row title="Automatisch ablegen" toggle={{ checked: file, onChange: setFile }} />
      </Group>
    </div>
  );
}
```

**Example: Single choice.** Group choice makes the rows a radio group; each Row option shows a check at its end. A disabled option says why in its subtitle.

```tsx
import { useState } from 'react';
import { Group, Row } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState<string | null>('liste');
  return (
    <Group choice={{ value: view, onChange: setView, label: 'Ansicht' }}>
      <Row option="liste" title="Liste" subtitle="Zeilen untereinander" />
      <Row option="kacheln" title="Kacheln" subtitle="Bilder im Raster" />
      <Row option="tabelle" title="Tabelle" subtitle="Erst ab Tablet-Breite" disabled />
    </Group>
  );
}
```

**Example: Booking rows with metaLine, unread and swipe.** Name and amount on the first line, the category under both; middle shows the purpose from 744 on. Swipe the first row left or right (finger or mouse) for its actions.

```tsx
import { useState } from 'react';
import { Amount, Group, IconChip, Row } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [unread, setUnread] = useState(true);
  return (
    <Group label="Buchungen">
      <Row
        unread={unread}
        lead={<IconChip icon="cart" color={2} />}
        title="Supermarkt Beispiel"
        subtitle="Lebensmittel"
        metaLine
        middle="Wocheneinkauf, Karte, 4. Dezember"
        value={<Amount value={-84.6} />}
        onClick={() => toast('Buchung')}
        swipe={{
          start: [{ label: unread ? 'Gelesen' : 'Ungelesen', icon: 'mailOpen', tone: 'accent', onAction: () => setUnread((u) => !u) }],
          end: [{ label: 'Archiv', icon: 'archive', tone: 'neutral', onAction: () => toast('Archiviert') }],
        }}
      />
      <Row
        lead={<IconChip icon="landmark" color={5} />}
        title="Acme AG"
        subtitle="Lohn"
        metaLine
        middle="Lohn Dezember"
        value={<Amount value={6250} tone="positive" signed />}
        onClick={() => toast('Buchung')}
      />
      <Row
        lead={<IconChip icon="ticket" color={4} />}
        title="Bahn"
        subtitle="Mobilität"
        metaLine
        middle="Halbtax, 3. Dezember"
        value={<Amount value={-20.3} />}
        onClick={() => toast('Buchung')}
      />
    </Group>
  );
}
```

**Example: Actions, end button and check button.** actions puts text actions on a line under the row; endAction is one small button beside it; checkButton is a round check of its own while the row still opens.

```tsx
import { useState } from 'react';
import { Button, Group, PageLead, Row, Stamp, TextAction } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [done, setDone] = useState(false);
  return (
    <Group label="Eingang">
      <Row
        title="Stromrechnung Dezember"
        subtitle={['12.12.', 'Energie Nord']}
        lead={<PageLead />}
        onClick={() => toast('Dokument')}
        actions={<><TextAction onClick={() => toast('Bezahlt')}>Bezahlt</TextAction><TextAction muted onClick={() => toast('Ausgeblendet')}>Nicht für mich</TextAction></>}
      />
      <Row
        title="Mietvertrag Nachtrag"
        subtitle={['11.12.', 'Projekt Nord']}
        lead={<PageLead />}
        onClick={() => toast('Dokument')}
        endAction={<Button size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>}
      />
      <Row
        title="Steuererklärung abgeben"
        subtitle="bis 31. März"
        checkButton={{ done, onToggle: setDone, label: 'Steuererklärung erledigt', ring: 'warning' }}
        tags={<Stamp tone="warning">Frist</Stamp>}
        onClick={() => toast('Aufgabe')}
      />
    </Group>
  );
}
```

**Example: Multiple choice.** Row select is a checkbox with the check at its end; the lead stays and a chosen title is not struck through.

```tsx
import { useState } from 'react';
import { Group, IconChip, Row } from './foundation/Design.js';

const CATEGORIES = [
  { id: 'essen', label: 'Lebensmittel', icon: 'basket', color: 3 },
  { id: 'mobil', label: 'Mobilität', icon: 'ticket', color: 4 },
  { id: 'wohnen', label: 'Wohnen', icon: 'house', color: 6 },
] as const;

export default function Example() {
  const [picked, setPicked] = useState<string[]>(['essen']);
  const flip = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Group label="Kategorien">
      {CATEGORIES.map((c) => (
        <Row key={c.id} lead={<IconChip icon={c.icon} color={c.color} />} title={c.label} select={{ selected: picked.includes(c.id), onChange: () => flip(c.id) }} />
      ))}
    </Group>
  );
}
```

## Rules

- MUST `list.row-in-group` A `Row` stands inside a `Group` (it renders an `<li>`); never build rows from own `<div>`s or put a group inside a row.
- MUST `list.one-target` A row does one thing as a whole: open, `check`, `toggle`, `option` or `select`. A second target goes in `endAction` (one small button), `actions` (text actions under the row) or `checkButton`, never as a button inside `title` or `end`.
- MUST `list.swipe-elsewhere` Every `swipe` action is also reachable without a swipe (the detail page, a `ContextMenu` in `end`, `actions`): swipe buttons are out of the tab order.
- MUST `list.choice-label` A `Group choice` has a `label` that names the choice; a `disabled` option says why in its `subtitle`.
- SHOULD `list.chevron-more` Leave the chevron off: rows that open show none. Use `more` for the show-all row at the end of a shortened list, `chevron` only for a row that opens a further list.
- SHOULD `list.subtitle-array` Pass a subtitle of several parts as an array (`['12.12.', 'Energie Nord']`): the module joins them with " · " and shortens only the last.
- SHOULD `list.amount-value` Put money in `value` as an `Amount`, and a date or due note in `meta` with `metaTone` when it is late or near.
- SHOULD `list.long` Set `Group long` only for lists of 50 rows and more; a short list gains nothing.
- NEVER `list.check-for-option` No `check` for a setting: a checked title is struck through and reads as done. Use `toggle`.

## Do and don't

**Do:** A setting is a `toggle`: the switch at the end says on or off.

```tsx
import { useState } from 'react';
import { Group, Row } from './foundation/Design.js';

export default function Example() {
  const [on, setOn] = useState(true);
  return (
    <Group label="Optionen">
      <Row title="Vor Fälligkeit erinnern" subtitle="3 Tage vorher" toggle={{ checked: on, onChange: setOn }} />
    </Group>
  );
}
```

**Don't:** A setting as a `check`: the title is struck through and reads like a finished task.

```tsx
import { useState } from 'react';
import { Group, Row } from './foundation/Design.js';

export default function Example() {
  const [on, setOn] = useState(true);
  return (
    <Group label="Optionen">
      <Row title="Vor Fälligkeit erinnern" subtitle="3 Tage vorher" check={{ checked: on, onChange: setOn }} />
    </Group>
  );
}
```

## Accessibility

- `Group` renders a `<ul>`; give it a `label` when the list has no visible section head above it.
- A row with `href` is a link, with `onClick` a `<button>` (`expanded` sets `aria-expanded`, `selected` sets `aria-current`). `check` and `select` render `role="checkbox"`, `toggle` `role="switch"`, each with `aria-checked`.
- `Group choice` renders `role="radiogroup"` named by `choice.label`; each `Row option` is a `role="radio"` with `aria-checked`, only the chosen one is in the tab order (every enabled one while none is chosen), and a `disabled` option is `aria-disabled` and skipped by the arrow keys.
- `checkButton` is its own `role="checkbox"` button named by its `label`; with `paused` or without `onToggle` it is an image with that label, not a button.
- The lead, the check marks, the switch and the unread dot are decorative (`aria-hidden`); say in the title or subtitle what they show. `IconChip` leads stay silent unless they get a `label`.
- Swipe actions have `tabIndex={-1}`: keyboard and screen reader users need the same actions elsewhere.
- Hover is a neutral surface with a mouse only; the focus ring shows on keyboard focus (`:focus-visible`).

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next row, end button, check button or text action |
| Enter | Opens a link row; presses a button row |
| Space | Presses a button row: checks, toggles, selects or chooses |
| Arrow Down, Arrow Right | In a `Group choice`: moves to the next option and chooses it |
| Arrow Up, Arrow Left | In a `Group choice`: moves to the previous option and chooses it |

## Content

- Title: the thing itself, short, sentence case ("Stromrechnung Dezember"), no full stop. The most telling word first.
- Subtitle: who or where and when, parts in an array; no repetition of the title.
- `meta`: relative time for the near past and future ("gestern", "in 3 Tagen"), a short date otherwise ("12. Jan.").
- The show-all row says how many: "Alle 24 Rechnungen".
- A disabled option's subtitle gives the reason, not "nicht verfügbar".

## Anatomy and tokens

Marked on the example Rows in a group. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Group: The box around the rows (a list), its title above it | `.ds-group` | `border-radius`: `--ds-group-radius`, `background`: `--ds-group-bg`, `box-shadow`: `--ds-group-ring`, `padding-block`: `--ds-hover-inset`, `padding-block`: `--ds-hover-inset-block` |
| 2 | Lead: Icon chip, avatar or date in the 44 column | `.ds-row__lead` | `align-self`: `--ds-lead-align` |
| 3 | Title: One line, cut with an ellipsis | `.ds-row__title` | `gap`: `--ds-space-6`, `font-size`: `--ds-type-16`, `line-height`: `--ds-leading-17`, `font-weight`: `--ds-row-title-weight` |
| 4 | Subtitle: Muted second line | `.ds-row__subtitle` | `gap`: `--ds-space-6`, `margin-top`: `--ds-size-1`, `font-size`: `--ds-type-14`, `line-height`: `--ds-leading-14`, `font-weight`: `--ds-row-subtitle-weight`, `color`: `--ds-color-text-muted` |
| 5 | Value: The figure at the end: an amount, a date, a count | `.ds-row__value` | `min-width`: `--ds-row-value-min`, `font-family`: `--ds-font-numeric`, `font-size`: `--ds-type-16`, `font-weight`: `--ds-weight-medium`, `color`: `--ds-color-text-positive`, `color`: `--ds-color-text-negative`, `color`: `--ds-color-text-warning`, `color`: `--ds-color-text-muted` |
| 6 | Chevron: The row opens something | `.ds-row__chev` | `width`: `--ds-row-chevron`, `height`: `--ds-row-chevron`, `margin-right`: `--ds-space-4`, `color`: `--ds-color-text-subtle`, `stroke-width`: `--ds-stroke-bold` |

Component tokens:

- `--ds-row-height` = `48px`
- `--ds-row-height-double` = `56px`
- `--ds-row-height-60` = `60px`
- `--ds-row-height-media` = `64px`
- `--ds-row-height-tall` = `72px`
- `--ds-row-estimate` = `60px`
- `--ds-row-estimate-media` = `76px`
- `--ds-row-pad` = `16px`
- `--ds-row-gap` = `12px`
- `--ds-row-lead` = `44px`
- `--ds-row-middle-width` = `180px`: Row middle: the column from the tablet on
- `--ds-row-middle-lines` = `2`: Row middle: lines before the ellipsis
- `--ds-row-chevron` = `13px`
- `--ds-row-value-min` = `7ch`
- `--ds-row-title-lines` = `2`
- `--ds-row-title-lines-wrap` = `3`
- `--ds-row-end-max` = `50%`: an end column never takes more than half the row
- `--ds-row-end-max-narrow` = `33%`: below 360 a third: a long meta wraps before the title is cut
- `--ds-row-title-weight` = `500`
- `--ds-row-title-weight-unread` = `600`
- `--ds-row-subtitle-weight` = `400`
- `--ds-row-subtitle-lines` = `3`: Row subtitleWrap: lines before it shortens
- `--ds-row-meta-weight` = `400`
- `--ds-row-dot-size` = `6px`: the unread dot in the 10 px air between the hover surface and the lead
- `--ds-group-bg` = `#ffffff` / `#1c1d22`
- `--ds-group-radius` = `10px`
- `--ds-group-ring` = `0 0 0 1px rgb(0 0 0 / 0.12), 0 0 0 0 tr…` / `0 0 0 1px rgb(255 255 255 / 0.12), 0 0 …`: flat: a line round the box; an elevation step: its shadow
- `--ds-group-gap` = `24px`: box to the next head or box (soft: 32)

## Props

### Group

A calm surface of rows (a <ul>; Row renders the <li>). Nothing in a group is a card again.

German search terms: Liste, Gruppe, Box, Kasten, Einträge, Zeilen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The rows (`Row`), and nothing else: a block of other content is a box of its own. |
| `flush` | `boolean` |  | Separators from the row edge (rows without a lead). |
| `lead40` | `boolean` |  | No longer changes anything: every lead sits in the one 44 column (kept for old call sites). |
| `tall` | `boolean` |  | Rows at least 60 high. |
| `foot` | `ReactNode` |  | The block's actions in a foot under the rows (from the text edge), for an action that does not fit into the section head: e.g. a primary and a quiet button. |
| `long` | `boolean \| 'media'` |  | Hundreds of rows: from the 25th row on a row off screen is skipped until it comes near (content-visibility), its height taken from --ds-row-estimate ('media': --ds-row-estimate-media) until it was drawn. Only for long lists (50 rows and more); a short list gains nothing. |
| `label` | `string` |  | The list's name for screen readers when no section head names it. |
| `choice` | `{ value: string \| null; onChange: (value: string) => void; label: string }` |  | The rows are a single choice (a radio group): each `Row option` is a radio with a check at its end; arrow keys move and choose, as in a native radio group. `label` names the group. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### Row

German search terms: Zeile, Eintrag, Listeneintrag, Liste, Buchung, Element, Häkchen, abhaken.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The row's name, one line (it shortens with an ellipsis; `wrap` lets it wrap). |
| `subtitle` | `ReactNode \| ReactNode[]` |  | One line under the title; an array joins with " · " and only the last part shortens. |
| `subtitleWrap` | `boolean` |  | The subtitle wraps instead of shortening (a sentence, a reason, a rule): up to `--ds-row-subtitle-lines` lines (3), the parts flow inline with " · ". |
| `lead` | `ReactNode` |  | The mark in the lead column: IconChip, Initials, Avatar, LogoLead, CalendarLead, PageLead. |
| `leadAlign` | `'start'` |  | 'start': the lead stands at the top of a tall row with the row's air (as the module's own large leads do), for an app's own lead (a medal, a thumbnail, a pair of avatars). |
| `value` | `ReactNode` |  | The figure at the end (an `Amount`, a count, a state). |
| `valueTone` | `Tone` |  | The value's tone (positive, negative, warning, muted …); colour never says it alone. |
| `meta` | `ReactNode` |  | A second, smaller line at the end under the value (a time, a date). |
| `metaTone` | `Tone` |  | The meta line's tone. |
| `end` | `ReactNode` |  | Anything at the end instead of value/meta (a switch, a button, a stamp). |
| `href` | `string` |  | The row is a link to this address (the whole row is the target). |
| `external` | `boolean` |  | With `href`: opens in a new tab (target=_blank, rel=noopener noreferrer), an arrow at the end instead of a chevron. |
| `onClick` | `() => void` |  | The row is a button (opens a sheet, a detail); prefer `href` for a page. |
| `chevron` | `boolean` |  | A chevron at the end: only where it says "more of this" (the show-all row, a row that opens a list); off by default, on for `more`. |
| `endAction` | `ReactNode` |  | One button at the row's end (a sibling of the row, never nested; same look in every group): a Button with size="small", variant secondary. The entry's hover covers it. |
| `check` | `{ checked: boolean; onChange: (checked: boolean) => void }` |  | A check row (a task): the row is a checkbox with the check in the lead column; a checked title is struck through (done). For an option that is on or off use `toggle`. |
| `toggle` | `{ checked: boolean; onChange: (checked: boolean) => void }` |  | A switch row: the row is a switch with the switch at the end. |
| `option` | `string` |  | In a `Group choice`: this row's value; the row is a radio with a check at its end. |
| `disabled` | `boolean` |  | An option that cannot be chosen now (`option`; dimmed, aria-disabled, arrow keys skip it). Say why in its subtitle. |
| `select` | `{ selected: boolean; onChange: (selected: boolean) => void; disabled?: boolean }` |  | A row of a multiple choice: a checkbox with the check at its end; the lead stays and a chosen title is not struck through (a pick, not a task done). |
| `checkButton` | `{ done: boolean; onToggle?: (done: boolean) => void; label: string; ring?: 'accent' \| Tone; color?: string; paused?: boolean }` |  | Its own round check button in the lead column (a task you tick off) while the row itself still opens (href, onClick): two targets, the check 44 wide. `ring`: a coloured ring (priority) around the open check. `color`: the ring and the done fill in a colour of the data (a person's colour, a token: `var(--ds-color-data-3)`). `paused`: a dashed ring with a pause mark and no button (it cannot be ticked off now). Without `onToggle` the check is a mark, not a button (a done entry that cannot be taken back); with it a done check takes it back (a history row). |
| `tags` | `ReactNode` |  | Small pills in the text column under the subtitle (labels, tags). |
| `middle` | `ReactNode` |  | A middle column from 744 on (a date, a person, a booking's purpose between the title and the value; up to two lines); hidden on a phone, where the subtitle carries it. With `metaLine` the middle and the end stand centred beside title and meta line. |
| `actionsLast` | `boolean` |  | `actions` under `after` instead of above it (a text first, then what to do with it). |
| `unread` | `boolean` |  | Bold title and a dot before it. |
| `selected` | `boolean` |  | The entry shown beside the list (SplitView): a ring on the entry, aria-current. |
| `wrap` | `boolean` |  | Title over up to three lines. |
| `size` | `'double' \| 'media' \| 'tall'` |  | `double`: two lines of text; `media`: a picture lead; `tall`: at least 60 high. |
| `metaLine` | `ReactNode` |  | Two-line grid: value top right, the subtitle and then `metaLine` under title and value to the end (on a phone the title gets the width the value leaves, the second line the whole row). `metaLine={true}`: only the subtitle, in that place (a booking: merchant and amount, the category under both). |
| `expanded` | `boolean` |  | The row opens something in place (aria-expanded). |
| `actions` | `ReactNode` |  | Text actions on a line under the row. |
| `after` | `ReactNode` |  | A slot under the row (a suggestion). |
| `swipe` | `{ start?: SwipeAction[]; end?: SwipeAction[] }` |  | Actions behind the row: `end` shows on a swipe to the left, `start` on a swipe to the right. A full swipe runs the first action of that side. |
| `flush` | `boolean` |  | Separator from the row edge for this row. |
| `more` | `boolean` |  | The "show all" row at the end of a shortened list: title in the link colour. |
| `link` | `(props: { href: string; className: string; children: ReactNode }) => ReactNode` |  | A link component of the app's router (gets href, className, children). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |
| `liProps` | `RowLiProps` |  | Attributes of the row's own `<li>`: a class and `data-*` (an entry's id), so keyboard navigation, a focus return or an animation finds the entry without `closest('li')`. The module's own classes stay; `ref`, `role` and children are the row's. |

## Changes

- v1.32.0: App side (no module change needed, only when you use them): forms whose options are `Row check` (struck through when checked, it is a task) use `Row select` or `toggle`; an app with `<input type="number">` of its own moves to `NumberField` or reads with `parseNumber`.
- v1.28.0: `Row swipe` / `swipeRelease` / `swipeArmed` (owner 2026-12-08): a full swipe commits past **half** the row as in Mail (`SWIPE_COMMIT` 0.5, was 0.6), and never before the side's actions are fully out and a finger's slip of 24 px beyond (`swipeCommitLine(actionsWidth, rowWidth)`, `SWIPE_OVERSHOOT`: three actions wider than half a narrow phone row open first). A test that swipes to 50-60 % to open a row now runs the first action: swipe to the actions' width instead. `commit` still takes another share.
- v1.28.0: `Row swipe`: the row keeps its ground while it springs back (`data-settling`), so the actions no longer show through its title and meta line; once the row is back they hide at once (they stayed visible through the transparent row for one more `--ds-duration-spatial`).
- v1.27.0: `useSwipe` / `Row swipe`: the mouse swipes too (main button, a drag on a desktop or a trackpad click-drag); the click that ends a mouse swipe does not open the row, the text under it is not selected and its link not dragged.
- v1.27.0: `Row swipe` as in Mail: a tap on an action runs it and closes the row at once (it stayed open until the next tap); the row follows the finger past its actions (no resistance) up to its width, the actions widen with it, and past the commit line (60 % of the row) the first action takes the whole width, its label at the row's edge (`data-armed`), and runs on release; the row springs back with the finger's speed (160 to 300 ms, `--ds-swipe-ms`; reduced motion: at once). While it springs back the row keeps the actions it showed (`data-settling`): an app that swaps an action on its run (read to unread, the other side and colour) shows the new one only once the row is closed. The widths are read once when the drag is decided, not on every move (a forced layout per move before). `useSwipe` returns `true` while the row settles (it returned nothing); `swipeOffset` follows the finger when given `rowWidth`. Screenshots of an open or swiping row change.
- v1.27.0: `Row checkButton` with `swipe`: the check slides with the row (it stayed and covered the start actions).
- v1.27.0: `Row liProps`: a class, a style and `data-*` on the entry's own `<li>` (keyboard navigation, a focus return or an animation finds the entry without `closest('li')`). Type `RowLiProps`.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [Key-value](https://platform-upstream.github.io/app-foundation/components/key-value.md)
- [Table](https://platform-upstream.github.io/app-foundation/components/table.md)
- [Amount and trend](https://platform-upstream.github.io/app-foundation/components/amount.md)
- [Icon chip and leads](https://platform-upstream.github.io/app-foundation/components/icon-chip.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
