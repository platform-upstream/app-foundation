# Segment

> Two to seven options side by side with a sliding thumb, for a view, a period or a short answer; ViewSwitch is a segment on a phone and text tabs beside the sidebar.

Source: https://platform-upstream.github.io/app-foundation/components/segment/

Status: Stable · since v1.23.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Segment, ViewSwitch } from './foundation/Design.js';
```

A `Segment` shows a few options in one track; the chosen one sits on a thumb that slides to the
next. It switches at once, inside the page. `ViewSwitch` picks the form by the breakpoint: a
segment on a phone and an upright tablet, text `Tabs` from the desk breakpoint.

**Example: Segment.** The thumb slides to the chosen option; the view changes at once.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

type Period = 'woche' | 'monat' | 'jahr';

export default function Example() {
  const [period, setPeriod] = useState<Period>('monat');
  return (
    <Segment<Period>
      label="Zeitraum"
      value={period}
      onChange={setPeriod}
      options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]}
    />
  );
}
```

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

**Example: Inline, open question and stacked.** inline beside a figure's label; value null while a yes/no question is open; stacked puts the icon over the word.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

export default function Example() {
  const [period, setPeriod] = useState('1j');
  const [paid, setPaid] = useState<string | null>(null);
  const [format, setFormat] = useState('liste');
  return (
    <div className="ds-stack">
      <Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={[{ value: '1m', label: '1M' }, { value: '1j', label: '1J' }, { value: 'max', label: 'Max' }]} />
      <Segment label="Schon zurückbezahlt?" value={paid} onChange={setPaid} options={[{ value: 'ja', label: 'Ja' }, { value: 'nein', label: 'Nein' }]} />
      <Segment stacked label="Darstellung" value={format} onChange={setFormat} options={[{ value: 'liste', label: 'Liste', icon: 'listChecks' }, { value: 'raster', label: 'Raster', icon: 'grid' }, { value: 'kalender', label: 'Kalender', icon: 'calendar' }]} />
    </div>
  );
}
```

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

**Do:** The number in `count`: muted, regular weight, part of the option's name.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

export default function Example() {
  const [hints, setHints] = useState('alle');
  return <Segment label="Hinweise" value={hints} onChange={setHints} options={[{ value: 'alle', label: 'Alle', count: 2 }, { value: 'achtung', label: 'Achtung', count: 1 }, { value: 'gut', label: 'Gut zu wissen', count: 1 }]} />;
}
```

**Don't:** The number in the label: it competes with the word and changes the option's width.

```tsx
import { useState } from 'react';
import { Segment } from './foundation/Design.js';

export default function Example() {
  const [hints, setHints] = useState('alle');
  return <Segment label="Hinweise" value={hints} onChange={setHints} options={[{ value: 'alle', label: 'Alle (2)' }, { value: 'achtung', label: 'Achtung (1)' }, { value: 'gut', label: 'Gut zu wissen (1)' }]} />;
}
```

**Example: ViewSwitch.** A segment on a phone and an upright tablet, text tabs from the desk breakpoint. Resize the window to see both.

```tsx
import { useState } from 'react';
import { ViewSwitch } from './foundation/Design.js';

export default function Example() {
  const [view, setView] = useState('gesamt');
  return (
    <ViewSwitch
      label="Sichten"
      value={view}
      onChange={setView}
      items={[{ value: 'gesamt', label: 'Gesamt' }, { value: 'konten', label: 'Konten' }, { value: 'depot', label: 'Depot' }, { value: 'plan', label: 'Plan' }]}
    />
  );
}
```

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

## Anatomy and tokens

Marked on the example Segment. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Track: The fill all options sit on | `.ds-segment` | `margin-top`: `--ds-group-gap`, `margin-top`: `--ds-space-12`, `min-height`: `--ds-control-lg`, `padding`: `--ds-segment-inset`, `border-radius`: `--ds-radius-segment`, `background`: `--ds-color-bg-fill`, `opacity`: `--ds-ratio-disabled`, `max-inline-size`: `--ds-segment-max`, `box-shadow`: `--ds-segment-track-ring` |
| 2 | Thumb: The chosen option's plate; it slides to the next choice | `.ds-segment__thumb` | `top`: `--ds-segment-inset`, `bottom`: `--ds-segment-inset`, `left`: `--ds-segment-inset`, `width`: `--ds-seg-w`, `width`: `--ds-segment-inset`, `width`: `--ds-seg-n`, `transform`: `--ds-seg-x`, `transform`: `--ds-seg-i`, `border-radius`: `--ds-radius-segment`, `border-radius`: `--ds-segment-inset`, `background`: `--ds-segment-thumb`, `box-shadow`: `--ds-segment-ring`, `transition`: `--ds-duration-spatial`, `transition`: `--ds-ease-spatial` |
| 3 | Option: One choice, 44 high as a target | `.ds-segment__option` | `z-index`: `--ds-z-raised`, `min-height`: `--ds-control-lg`, `min-height`: `--ds-segment-inset`, `padding`: `--ds-space-0`, `padding`: `--ds-space-12`, `border-radius`: `--ds-radius-segment`, `border-radius`: `--ds-segment-inset`, `font-size`: `--ds-type-14`, `font-weight`: `--ds-weight-medium`, `color`: `--ds-color-text-muted`, `inset`: `--ds-target`, `outline-offset`: `--ds-border-2`, `padding-inline`: `--ds-space-4`, `min-width`: `--ds-target`, `border-radius`: `--ds-radius-control` |

Component tokens:

- `--ds-segment-inset` = `2px`
- `--ds-segment-max` = `480px`: from the tablet on the segment takes its content's width
- `--ds-segment-thumb` = `#ffffff` / `#ffffff3d`
- `--ds-segment-ring` = `0 1px 2px rgb(0 0 0 / 0.1), 0 0 0 0.5px…` / `0 1px 2px rgb(0 0 0 / 0.4), 0 0 0 0.5px…`
- `--ds-segment-text` = `#121418` / `#f2f3f5`
- `--ds-segment-divider` = `#555b654d` / `#a7adb64d`
- `--ds-segment-track-ring` = `inset 0 0 0 1px #e3e5e9` / `inset 0 0 0 1px #31333a`
- `--ds-segment-count` = `#555b65` / `#a7adb6`
- `--ds-segment-float-track` = `#ffffff` / `#23252b`
- `--ds-segment-float-shadow` = `0 4px 12px rgb(16 24 40 / 0.08), 0 1px …` / `0 4px 12px rgb(0 0 0 / 0.4), 0 1px 2px …`
- `--ds-segment-float-thumb` = `#e9effb` / `#1e2940`
- `--ds-segment-float-text` = `#555b65` / `#a7adb6`
- `--ds-segment-float-text-active` = `#121418` / `#f2f3f5`
- `--ds-segment-icon` = `20px`: stacked: the icon over its word

## Props

### Segment

German search terms: Umschalter, Auswahl, Zeitraum, Ansicht, Woche, Monat, Jahr, wählen, umschalten.

| Prop | Type | Default | Description |
|---|---|---|---|
| `options` (required) | `Array<{ value: T; label: ReactNode; count?: ReactNode; disabled?: boolean; testId?: string; icon?: IconLike }>` |  | `icon`: a symbol before the word (with `stacked` above it). |
| `value` (required) | `T \| null` |  | null: nothing chosen yet (no thumb, no option pressed; a yes/no question still open). |
| `onChange` (required) | `(value: T) => void` |  | Called with the chosen option's value; the view switches at once. |
| `label` (required) | `string` |  | The group's name for screen readers ("Zeitraum"). |
| `small` | `boolean` |  | In a section head: smaller pill, same 44 target. |
| `inline` | `boolean` |  | Beside a label (a figure's period): --ds-control-sm high and as wide as its words, on the phone too. |
| `wide` | `boolean` |  | Many options (up to 7): tighter, almost edge to edge below 360. |
| `disabled` | `boolean` |  | The choice shows but cannot change (while a change is saved, for readers without the right). |
| `floating` | `boolean` |  | Over a photo, a canvas or a map (a stage): an opaque raised track with a shadow and a tinted thumb, so the words read (AA) on any background, light, dark or colourful. |
| `stacked` | `boolean` |  | The option's icon (20) over a 14 word, --ds-control-lg high (a format, a tool). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### ViewSwitch

Views as a segment on a phone and text tabs beside the sidebar. Views that are routes give each item an `href` (and `link`): beside the sidebar a nav of links; on a phone the segment calls `onChange`, where the app navigates.

German search terms: Ansicht, Ansichten, wechseln, Reiter, Umschalter.

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` (required) | `ViewItem[]` |  |  |
| `value` (required) | `string` |  |  |
| `onChange` (required) | `(id: string) => void` |  |  |
| `label` (required) | `string` |  |  |
| `idBase` | `string` |  |  |
| `link` | `TabsLink` |  |  |

## Changes

- v1.32.0: On a phone (below 744) a full-width `Segment`'s options are equally wide where their words fit (iOS); a longer one keeps its words and the others share the rest (its label no longer shrinks to an ellipsis; a segment too narrow for its words is still a `ds-segment-cut` finding). Screenshots of segments change.
- v1.24.0: Floating controls on a picture, map or canvas (F28): `Segment floating` (an opaque raised track with a shadow and a tinted thumb, `--ds-segment-float-*`), `.ds-float` for any button, `Stage` (the picture fills its box), `StageControls place` (top, bottom, top-end, bottom-end; they wrap, never overlap), `Inspector` (details beside the stage, not modal: no scrim, no focus trap, Escape closes; a bottom panel of at most half the height on a phone, a card at the right from 900). Like the iOS floating material and Material 3 floating toolbars, the control carries its own opaque surface, so its words keep 4.5:1 on light, dark and colourful pictures (lab test measures each option on all three, in light and dark).
- v1.24.0: `Segment options[].icon` (F27, an icon over the word with `stacked`), `TextAction wrap`, `KeyValue dense` (F25).
- v1.24.0: haus: knob buttons and `.ds-switch` markup → `SwitchButton`; `.detail`, `.cab-panel`, `.h3d-float` → `Stage`, `StageControls`, `Inspector`, `Segment floating`; own `StatBand`, `TextAction` and `KeyValue` overrides → `StatBand inline`, `TextAction wrap`, `KeyValue dense`.
- v1.24.0: sticker: `FormatChoice` and similar radio tiles of rows → `Group choice` with `Row option`; segment icons drawn by hand → `Segment options[].icon`.
- v1.23.0: Phone top bar: a long title no longer runs under Back and the actions (measured, `--ds-topbar-need`); an app's own inset workaround can go. Count pills at icons read `--ds-badge-bg`/`--ds-badge-ink`, sidebar entries `--ds-sidebar-weight`/`-active`. `ViewSwitch` items take `value` as well as `id`; `data-drop` works on any table inside `.ds-table-wrap`.
- v1.23.0: Small additions: `Row subtitleWrap` (the subtitle wraps up to `--ds-row-subtitle-lines`, 3, instead of shortening; replaces an app's own `white-space: normal` on `.ds-row__subtitle`); `Row external` and `TextAction external` (with `href`: a new tab, `rel="noopener noreferrer"`, an arrow at the end; `TextAction` also takes `target` and `rel`), replacing a raw `<a className="ds-textaction" target="_blank">` or a `link` callback that only added `target`; `Segment disabled` (the choice shows, not changeable) and `options[].disabled`, `options[].testId`; `.ds-stack > *` has `min-width: 0` (an app's own rule for it goes).
- v1.23.0: Changes in existing blocks: - `PageTopBar` with `back` (from the page or its prop) is `mode="bar"` unless the app sets a mode: Back shows on a sub-page from the start. An app's `mode={back ? 'bar' : 'large'}` goes. - `Row leadAlign="start"`: an app's own large lead (a medal, a thumbnail) stands at the top of a tall row like the module's leads; `.ds-avatar` leads do it by themselves. An app's `:has()` rule for its leads goes. - `Logo`: a module icon (`svg.ds-i`) keeps its strokes (a line glyph); `.ds-logo--fill` on the logo, or an `<svg>` without `ds-i`, fills as before. - `Segment value={null}`: nothing chosen yet (no thumb, nothing pressed). Every option carries `data-value`; `Sheet id`. Segments place their thumbs together in one frame (all reads, then all writes): a page with several segments lays out once. - Press state: segment options and text tabs show `--ds-color-bg-pressed` in the frame of the touch (an app's own `:active` rules go). - `.app-shell-main` has `scroll-padding-top: var(--ds-sticky-top)`: a focused field or an anchor is not hidden under the top bar (an app's own rule goes). - Page head: a text main action keeps the full page margin; the lead under a short title always takes its own line (it never moves beside the title from 744); `.ds-prose code` is exempt from `ds-text-inset`.
- v1.23.0: Last step of the series (for apps on a v1.23.0 pre-release; registry files in `design`, `profile`, `phone-audit`, `motion`, `scroll-edges` and `pwa-shell`, `sync` after the bump): - Settings person row: the lead column grows with its lead (`minmax(--ds-row-lead, max-content)`), a group with a large `Avatar` sets `--ds-row-lead` to its size: the name no longer starts under the photo. - `LargeTitle` fits a long word beside the head buttons: it measures the room and the widest word, shrinks the title down to `--ds-largetitle-shrink-min` (0.8) and below that gives the title its own line under logo and buttons (`data-shrunk`, `data-stacked`). The title never runs under a button. An app's shorter button words and hidden head buttons can come back. - Profile: `ProfileProvider language="de"` pins the language and hides the language choice; without `themes` the appearance choice is gone and a stale stored theme is dropped. Both stay on by default. The direct-link card (`a.pf-card`, no `quick`/`account`) carries `aria-current="page"` on the settings page and has no underline; every card has a press state; initials read `--ds-color-text-on-accent` (a light accent keeps its contrast). `?theme=dark` (`data-query-key`) wins over the stored choice for the whole page (`data-theme-forced`). `ProfileMenu sections` is a type error and logs an error at run time: the sections belong on `/settings` (`ProfileSettings`). - Profile menu everywhere (owner): `ProfileMenu logoutHref` (default `/cdn-cgi/access/logout`, the access proxy's sign-out) adds "Abmelden" after the account entries, so the card always opens the menu with Settings and Sign out. It is left out when `account` already links there or has an entry of that name; `logoutHref={false}` (and no other entries) keeps the old direct link to the settings page. - Settings person row (owner, urgent): the photo is a fixed 64 lead on the settings page (`--ds-avatar-size-lg` there), the name and the "role · e-mail" line start after it and end with an ellipsis. New audit rule `ds-text-on-image`: a row's, link's or button's text over its own picture (photo, avatar, icon chip, logo); badges placed absolutely are left out. - Logo tile flat (owner): `.ds-logo` is one colour, brand keys `--brand-logo-field` (default `--brand-core`) and `--brand-logo-ink` (default `--brand-on-core`); `--ds-logo-fill` is `none` (a brand may still set a gradient there). A line glyph of the app icon system (`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">`) keeps its strokes in `.ds-logo` without the `ds-i` class. - `Trend` (new): a change as a pill, "↑ 5.95 %" with a circled arrow, green up, red down, muted at zero, de-CH numbers, read out "plus …"/"minus …" (`label` before it, `words` for another language). Colours: `--brand-positive` (the fresh mark green, default #43a047) and `--brand-positive-text` (text, AA on the box and the pill); tokens `--ds-color-positive-mark`, `--ds-color-positive-soft`, `--ds-color-negative-mark`, `--ds-color-negative-soft` beside the existing `--ds-color-positive`/`-negative`. The box surface is a brand key already: `--brand-surface` (boxes) over `--brand-page` (the page). - `LogoLead` (new): a logo of any shape (a bank, a shop) as row lead in a fixed 40 frame (`--ds-logolead-size`); wide, tall and square logos fill the same optical area (`--ds-logolead-area`, 0.62), `object-fit: contain`. - Presets from the brand file (`--brand-list`, `--brand-elevation`, …) apply once from the first shell part that mounts (sidebar, tab bar, top bar or `PageProvider`); before, only the sidebar applied them, so a phone never did. The `data-ds-*` attributes in index.html stay the way to have them before the first paint. - `ListSheet` names its list box by the sheet title (axe `aria-input-field-name`); `Sheet titleId` takes an own id for the title. - `Row leadAlign="start"` and rows with an `Avatar` lead also set the air above the lead (`--ds-lead-block`): own leads sit like the module's. - `Row external` with `endAction` stays inside its row. - A chip with a short word (a weekday "Mo") is at least `--ds-target` (44) wide. - `Select` (also `bare`) keeps its text clear of the chevron; `textarea.ds-input` is a text area (minimum height `--ds-field-area`, padding 12, resize) like `.ds-field textarea`. - `Segment`: the first placement of the thumb has no transition, the track clips (`overflow-x: clip`): a segment shown late no longer slides in or scrolls. - `Segment` reads as one control (as iOS draws it): a hairline between two options that are not chosen (`--ds-segment-divider`, it fades beside the chosen one), a fine ring on the track (`--ds-segment-track-ring`), and `options[].count` for a muted number after the label ("Alle 2"; `--ds-segment-count`). A plain segment fills its parent on a phone; an app wrapper that sizes it to its content (a flex row, an `overflow-x` box) makes it end mid-row. New audit rule `ds-segment-parts`: from three options on, two neighbours that are not chosen need a visible line between them. - `ChoiceCards`: hints and labels break long words (hyphens where the page has a `lang`, else anywhere), so a tile never grows past its column; the check sits on a surface circle (seen on a colour); tiles stop at `--ds-choice-max` (200) per column, so two columns are not 540 wide on a desktop; `dense` is a grid of small tiles (48, label read out only) for many emojis or colours. - Dense grids: `data-ds-grid` on a grid of small cells (a month's days, a palette) lowers the tap floor to 32 and lets the cells sit closer than the action gap. - Audit false alarms gone: `ds-glued-text` skips `.ds-sr`, text clipped to nothing (KaTeX MathML) and the hidden end of an ellipsis; `ds-text-inset` skips text at the edge of a sideways-scrolling box that has more content beyond, also inside a child that does not scroll itself (a `pre` in a scroller); `ds-page-margin` skips wrapping chip rows in a box or row; `ds-overlay-scroll` takes a `Sheet tall`'s own height; `autofocus` is not checked on desktop sizes (no on-screen keyboard). `PlatformRule.run(page, context)` gets the route's `ignore`, so the shared `designRules()` honour an `ignore` a route adds. - New findings: `ds-page-margin` reports settings groups and boxes outside `.ds-content` that touch the window side on a phone; `ds-desktop-block` reports `.ds-settings` outside `.ds-content` and a footer-slot child (composer, banner) off the centred block. - Fewer forced layouts on a page change (`motion`, `scroll-edges`, `pwa-shell`, `design`): `useSlidingIndicator`, `useScrollEdges` and the shell's slot heights read from a `ResizeObserver` (after the browser's layout, before the paint) instead of in the commit; `useScrollEdges` binds once per element instead of after every render; `fonts.ready` is read only while fonts load; `useBreakpoint` does not read the width again on mount; `Stacks` measures nothing with one column; the slot heights on `<html>` are written only when they change. Nothing to change in the apps. - `pwa-shell` `lazyPage(load, name)` (new file `src/foundation/lazyPage.ts`): a page from its own chunk that renders at once when the chunk is already here (preloaded or opened before), instead of `lazy()`'s tick of suspense that React holds back up to 300 ms; one shared request for `lazy()` and `.preload()`, a failed load is tried again; a loader with `loaded()` lets a page preloaded elsewhere count too. Inside a `Suspense` as before. - Phone-audit helpers: `openProfileMenu` follows a direct-link card and waits for the settings page; `perfAudit` takes the start time of the input when it comes (a click that waited for an animation no longer counts the wait as first paint). - Docs only: `perf.spec.ts` is not a gate in the image build (shared builders make times noise); run it with `PERF=1` on a quiet machine. `[data-ds-scroll-x]` marks content that scrolls sideways on purpose (code, tables, formulas). An image as row lead is `IconChip logo={<img …/>} logoFill`. Opening a sheet over a long list: keep the page's element stable (`useMemo`, or the sheet's state in a component of its own), or every open re-renders the list; `showModal()` itself costs about 40 ms over 17 000 elements at 4x CPU. - Delete in the apps after the bump: - chat: `skip: ['ds-text-inset']` and the ignore `.katex-mathml` in `e2e/phone.spec.ts`. - console: `axe.disableRules: ['aria-input-field-name']` of the route `start page sheet`; the direct-link card becomes the menu (drop `quick`/`account` emptiness tricks, the default "Abmelden" comes from the module); the route `profile card` becomes `openProfileMenu`. - directory: the same `axe.disableRules`; the direct-link card becomes the menu (as console), the route `profile card` becomes `openProfileMenu`; `tall` back on `LiveSheet`; the `.ds-row--lead-start { --ds-lead-block }` rule in `dir.css`; `skip: ['ds-text-inset']` of the route `matrix`; the second run with `skip: ['autofocus']` for desktop sizes. - ferien: `ignore: '.fer-day'` (mark the day grid `data-ds-grid`); `skip: ['ds-overlay-scroll']` of the route `reise-paper`; the raw `target="_blank"` link in `trip/Connect.tsx` (`Row external`); `.fer-chipwrap`, `.fer-variants` (`ChipRow wrap`); `.fer-emojis`, `.fer-colors` (`ChoiceCards dense`). - fit: `--ds-lead-block` in `app.css` (`leadAlign="start"` does it). - haus: the per-route `designRules()` (back to the shared ones with the route's `ignore`); the `.pf-card` exception of the press test. - omni: `.pf-initials` in the audit ignore; `PersonMark` may put its `.ds-sr` after the mark again; the own `.field` class on text areas (`.ds-input`). - paper: `skipOn('/settings')` for `a.pf-card` in `e2e/clicks.spec.ts`; the ignore `.dk-path .crumbs`; `skip: ['autofocus']` of the route `ask`. - sticker: `skip: ['ds-segment-cut']` of the route `editor`; the short head button "+ Album" and the short hint may take their long words again. - finance: check whether the settings head may show all its buttons and "Demo" again; Hints filter (`features/insights/Hints.tsx`): drop the `overflow-x-auto` wrapper and the flex row around `Segmented` so the segment fills the row, pass the counts as `count` instead of in the label string (`Segmented` forwards it). - finance: `page()` in `web/src/routes.tsx` (`lazyPage` from `foundation/lazyPage.js`; the `LOAD` loaders with `loaded()` keep working). - paper: `web/src/lib/lazyPage.ts` (import `lazyPage` and `LazyPage` from the foundation). - finance: `data-ds-list`/`data-ds-elevation` in `web/index.html` may stay (first paint) but are no longer needed for the phone. - every app: `sections` on `ProfileMenu`, if still passed; an own "Abmelden" entry in `ProfileMenu account` (the module adds it); an own logo gradient or field colour in the brand file (set `--brand-logo-field`/`--brand-logo-ink` if the tile is not the core).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Tabs](https://platform-upstream.github.io/app-foundation/components/tabs.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [Choice cards](https://platform-upstream.github.io/app-foundation/components/choice-cards.md)
- [Select](https://platform-upstream.github.io/app-foundation/components/select.md)
- [Stage](https://platform-upstream.github.io/app-foundation/components/stage.md)
- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
