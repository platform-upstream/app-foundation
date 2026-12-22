# Settings

> The app's settings on one page: SettingsPage, groups of SettingRow (switch, segment, choice, link) and LookPicker for look steps.

Source: https://platform-upstream.github.io/app-foundation/components/settings/

Status: Stable · since v1.23.0 · last changed v1.44.3 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { SettingsPage, SettingsGroup, SettingRow, LookPicker, LookSwatch } from './foundation/Design.js';
```

Settings live on one page, `/settings`, as iOS does: groups of rows under section heads, one column
at the form width, centred on a wide screen. `SettingRow` covers the four kinds of setting;
`LookPicker` shows a few look steps (corners, shadows) as pictures.

**Example: A settings page.** Groups of rows under section heads at the form width: a switch, a segment for two or three short values, a choice in a list sheet, links to pages below.

```tsx
import { useState } from 'react';
import { SettingRow, SettingsGroup, SettingsPage } from './foundation/Design.js';

export default function Example() {
  const [lang, setLang] = useState('auto');
  const [compact, setCompact] = useState(false);
  const [start, setStart] = useState('heute');
  return (
    <SettingsPage label="Einstellungen">
      <SettingsGroup title="Allgemein" id="set-general">
        <SettingRow kind="segment" icon="textSize" label="Sprache" segmentLabel="Sprache" value={lang} onChange={setLang}
          options={[{ value: 'auto', label: 'Auto' }, { value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]} />
        <SettingRow kind="switch" icon="listChecks" label="Kompakte Listen" hint="Mehr Zeilen auf einen Blick" checked={compact} onChange={setCompact} />
      </SettingsGroup>
      <SettingsGroup title="App" id="set-app" foot="Die Startseite gilt auf allen Geräten.">
        <SettingRow kind="choice" icon="house" label="Startseite" value={start} onChange={setStart} closeLabel="Schliessen"
          options={[{ value: 'heute', label: 'Heute' }, { value: 'eingang', label: 'Eingang' }, { value: 'mappen', label: 'Mappen' }]} />
      </SettingsGroup>
      <SettingsGroup title="Verbindungen" id="set-links">
        <SettingRow kind="link" icon="mail" label="Postfach" value="verbunden" onClick={() => undefined} />
        <SettingRow kind="link" icon="database" label="Daten und Import" onClick={() => undefined} />
      </SettingsGroup>
    </SettingsPage>
  );
}
```

## When to use

- The app's settings page: `SettingsPage` with `SettingsGroup`s in this order: the person (photo, name, account), "Allgemein" (language, appearance), the app's own switches and choices, connections, pages below.
- An on/off setting: `SettingRow kind="switch"` (the whole row toggles).
- Two or three short values: `kind="segment"`. More values: `kind="choice"` (the value at the end, a `ListSheet` to pick from).
- A page below or a connection: `kind="link"` with the value at the end and a chevron.
- A look step (corner, shadow) picked by sight: `LookPicker` inside a `SettingsGroup`.

## When not to use

- A form that creates or edits data: `Field`s in a form column or a `Sheet`.
- Quick switches in the profile menu: the profile module's menu holds at most two, and one entry to this page.
- A list of entries with their own actions: `Group` and `Row`.

**Example: LookPicker for corners and shadows.** A radio group of look steps, each a small picture with its word. The pictures keep their size; a choice moves nothing.

```tsx
import { useState } from 'react';
import { LookPicker, SettingsGroup, TextAction } from './foundation/Design.js';

export default function Example() {
  const [shape, setShape] = useState('medium');
  const [elevation, setElevation] = useState('flat');
  return (
    <SettingsGroup title="Darstellung">
      <LookPicker label="Rundung" kind="shape" value={shape} onChange={setShape}
        action={shape !== 'medium' ? <TextAction onClick={() => setShape('medium')}>Standard</TextAction> : undefined}
        options={[{ value: 'sharp', label: 'Eckig' }, { value: 'medium', label: 'Knapp' }, { value: 'soft', label: 'Weich' }, { value: 'round', label: 'Rund' }, { value: 'rounder', label: 'Sehr rund' }]} />
      <LookPicker label="Schatten" kind="elevation" value={elevation} onChange={setElevation}
        options={[{ value: 'flat', label: 'Aus' }, { value: 'raised', label: 'Leise' }, { value: 'deep', label: 'Tief' }]} />
    </SettingsGroup>
  );
}
```

**Example: LookSwatch on its own.** One look step as a picture (a box at 60 % on the page tone), for a choice the app lays out itself: here a grid of fixed cells, a word under each. Decoration only.

```tsx
import { LookSwatch } from './foundation/Design.js';

const STEPS = [
  { shape: 'sharp', word: 'Eckig' },
  { shape: 'soft', word: 'Weich' },
  { shape: 'rounder', word: 'Sehr rund' },
  { elevation: 'raised', word: 'Leise' },
  { elevation: 'deep', word: 'Tief' },
] as const;

export default function Example() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, var(--ds-look-tile-max))', justifyContent: 'center', gap: 'var(--ds-space-16) var(--ds-look-gap)', inlineSize: '100%' }}>
      {STEPS.map((s) => (
        <div key={s.word} style={{ display: 'grid', justifyItems: 'center', gap: 'var(--ds-space-6)' }}>
          <LookSwatch shape={'shape' in s ? s.shape : undefined} elevation={'elevation' in s ? s.elevation : undefined} />
          <span className="ds-muted">{s.word}</span>
        </div>
      ))}
    </div>
  );
}
```

## Rules

- MUST `settings.one-page` All settings sit on one page (`/settings`, or `#/settings`), reached from the profile card and, on a desktop, from a sidebar entry; Back on it is `phoneOnly`.
- MUST `settings.order` Groups stand in the order person, "Allgemein", the app's own, connections, pages below.
- MUST `settings.saved` A change takes effect and is saved at once; the page has no Save button.
- SHOULD `settings.kind` Pick the row by the value: `switch` for on/off, `segment` for two or three short values, `choice` for more, `link` for a page below.
- SHOULD `settings.hint` A `hint` says what the setting does when the label alone does not; it wraps, never cut.
- SHOULD `settings.group-id` A `SettingsGroup` with a `title` gets an `id`, so the section is named by its head.
- NEVER `settings.switch-group` No row of switches for one value with several options; that is a `segment` or a `choice`.

## Do and don't

**Do:** One value with three options is one row with a segment.

```tsx
import { useState } from 'react';
import { SettingRow, SettingsGroup } from './foundation/Design.js';

export default function Example() {
  const [lang, setLang] = useState('de');
  return (
    <SettingsGroup title="Allgemein">
      <SettingRow kind="segment" label="Sprache" segmentLabel="Sprache" value={lang} onChange={setLang}
        options={[{ value: 'auto', label: 'Auto' }, { value: 'de', label: 'DE' }, { value: 'en', label: 'EN' }]} />
    </SettingsGroup>
  );
}
```

**Don't:** Three switches for one value: the person cannot tell that they exclude each other.

```tsx
import { useState } from 'react';
import { SettingRow, SettingsGroup } from './foundation/Design.js';

export default function Example() {
  const [lang, setLang] = useState('de');
  return (
    <SettingsGroup title="Allgemein">
      <SettingRow kind="switch" label="Sprache automatisch" checked={lang === 'auto'} onChange={() => setLang('auto')} />
      <SettingRow kind="switch" label="Deutsch" checked={lang === 'de'} onChange={() => setLang('de')} />
      <SettingRow kind="switch" label="Englisch" checked={lang === 'en'} onChange={() => setLang('en')} />
    </SettingsGroup>
  );
}
```

## Accessibility

- `SettingsPage` is a named `group` when it gets `label`; it marks the shell `data-ds-page="form"` for the centred column.
- `SettingsGroup` is a `<section>`, named by its head when it has `title` and `id`.
- `SettingRow kind="switch"` is one button with `role="switch"` and `aria-checked` (the whole row toggles); `segment` is a `group` of buttons named by `segmentLabel`, the chosen one `aria-pressed`; `choice` opens a `ListSheet` named by the label.
- `LookPicker` is a `radiogroup` named by `label`; one option is in the tab order, the arrow keys move and pick. Each picture is `aria-hidden`, the word names the option.
- `LookSwatch` is decoration (`aria-hidden`); give the choice it illustrates its own words.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves from row to row and through a segment's options; into a LookPicker onto its chosen option |
| Enter, Space | Toggles a switch row, picks a segment option, opens a choice or a link |
| Arrow keys | In a LookPicker: the next or previous option, picked at once |

## Content

- Labels are nouns for what is set: "Sprache", "Startseite", "Kompakte Listen"; no "Aktivieren".
- `hint` is a short sentence about the effect: "Mehr Zeilen auf einen Blick".
- A link row's `value` shows the state: "verbunden", a count.
- `foot` under a group adds one fact that applies to the whole group.

## Props

### SettingsPage

The app's settings on one page (/settings), as iOS does: groups of rows under section heads, one column at the reading measure. Groups in this order: the person (photo, name, account), general (language, appearance), the app's own switches and choices, connections, pages below. The profile menu keeps at most two quick switches and one entry to this page. It marks its shell (`data-ds-page="form"`), so head and column stand together in the middle of a wide screen, as `.ds-page--form` does for a form page.

German search terms: Einstellungen, Einstellungsseite, Optionen, Konfiguration.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The SettingsGroups, in the order person, general, the app's own, connections, pages below. |
| `label` | `string` |  | Names the column as a group for screen readers. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### SettingsGroup

One group of settings: a section head over its rows, an optional note under the box.

German search terms: Einstellungen, Gruppe, Optionen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The SettingRows (or LookPicker, Row). |
| `title` | `ReactNode` |  | The section head's words; without it the rows stand under the previous group. |
| `foot` | `ReactNode` |  | A muted note under the box (what the settings change). |
| `id` | `string` |  | The head's id; with `title` it names the section. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### SettingRow

One setting as a row of a SettingsGroup.

German search terms: Einstellung, Option, Einstellungszeile, Zeile.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `ReactNode` |  | The setting's name, the row's title. |
| `kind` (required) | `'switch' \| 'segment' \| 'choice' \| 'link'` |  | The row's control: switch, segment, choice (a list sheet) or link. |
| `hint` | `ReactNode` |  | A muted sentence under the label (what the setting does); it wraps, never cut. |
| `icon` | `IconLike` |  | An icon chip before the label. |
| `checked` | `boolean` |  | kind switch: on or off. |
| `onChange` | `((checked: boolean) => void) \| ((value: string) => void)` |  | Called with the new state (switch), the chosen value (segment, choice). |
| `value` | `string \| ReactNode` |  | The chosen value (segment, choice); with kind link the words at the end. |
| `options` | `Array<{ value: string; label: ReactNode }> \| ListOption[]` |  | The values to choose from (segment: two or three short ones; choice: a list sheet's). |
| `segmentLabel` | `string` |  | kind segment: the segment's name for screen readers. |
| `closeLabel` | `string` |  | kind choice: the list sheet's close button name ("Schliessen"). |
| `href` | `string` |  | kind link: the page's URL. |
| `onClick` | `() => void` |  | kind link: called on a press (instead of or with `href`). |
| `link` | `RowProps['link']` |  | kind link: the app router's link component (Row `link`). |
| `external` | `boolean` |  | kind link: opens in a new tab with an arrow instead of the chevron. |

### LookPicker

A setting with a few look steps side by side, each a picture with its word (the profile module's "Darstellung"): an entry of a SettingsGroup (a list item), a radio group with arrow keys. The words wrap (at syllables), the pictures keep their size: a choice moves nothing.

German search terms: Aussehen, Darstellung, Stil, wählen, Einstellung, Rundung, Schatten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The setting's name (Rundung, Schatten): the head of the entry and the radio group's name. |
| `kind` (required) | `'shape' \| 'elevation'` |  | Which look the steps show: their corner or their shadow. |
| `options` (required) | `Array<{ value: T; label: string }>` |  | The steps in order: each a value (the step's name) and its word under the picture. |
| `value` (required) | `T` |  | The chosen step. |
| `onChange` (required) | `(value: T) => void` |  | Called with the step chosen by tap or arrow key. |
| `action` | `ReactNode` |  | At the end of the head: a text action (back to the app's own step). |

### LookSwatch

A look step as a small picture: a real box at 60 % on the page tone, with the step's corner (`shape`) or shadow (`elevation`); what is not given comes from the page as it is.

German search terms: Aussehen, Darstellung, Muster, Vorschau, Stil.

| Prop | Type | Default | Description |
|---|---|---|---|
| `shape` | `string` |  | The corner step to show (a value of the shape setting); default: the page's own. |
| `elevation` | `string` |  | The shadow step to show (a value of the elevation setting); default: the page's own. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.44.3: `LookPicker`: the gap between steps now lies inside the steps (half on either side, the row of steps reaching half a gap past the row's text), so a step's word has the gap's room ("Sehr rund" stays on one line in five steps on a 390 phone).
- v1.39.0: `SettingRow` with a segment keeps every option in a narrow pane (the row's end is no longer capped at half the row).
- v1.26.0: `SettingRow`: `hint` wraps (`subtitleWrap`) instead of an ellipsis, as in the profile menu.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Segment](https://platform-upstream.github.io/app-foundation/components/segment.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Forms](https://platform-upstream.github.io/app-foundation/patterns/forms.md)
