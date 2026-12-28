# Design language (registry module `design`)

The shared look of the first-party apps: direction "F Kombi" at colour level "ausgewogen"
(balanced). It is the one look-bearing registry module (handbook decision 0006); every other
module stays look-neutral (handbook 0005). An app installs it like any module and keeps only its
brand inputs, its content and the few things that are truly its own.

```bash
go tool frontend-registry install -target . -modules design
go tool frontend-registry check   -target . -modules design
```

`design` requires `pwa-shell`, `sheet`, `toast`, `motion`, `touch`, `scroll-edges`, `palette` and
`phone-audit`; the installer adds them. Files in the app:

| File | What |
|---|---|
| `src/foundation/design-tokens.css` | every look value as a variable, four levels, light and dark |
| `src/foundation/design.css` | the components in `@layer design.components`, plain classes |
| `src/foundation/Design.tsx` | React building blocks over those classes |
| `src/foundation/DesignShell.tsx` | top bar, large title, tab bar, more sheet, sidebar |
| `src/foundation/DesignCommand.tsx` | the command palette (`CommandSheet`, `useCommandSheet`) on the logic of the module `palette`, which `design` installs with it |
| `src/foundation/DesignFile.tsx` | choosing and dropping files (`FileButton`, `useFileDrop`, `DropHint`) |
| `src/foundation/DesignAi.tsx` | work of the AI to follow, approve and check (`WorkPlan`, `ApprovalCard`, `ChangeList`) |
| `src/foundation/DesignKit.tsx` | the kit page (every block, the app's palette, its contrast) |
| `src/foundation/design-core.ts` | logic without React: brand API, contrast, amounts, swipe, placement |
| `src/foundation/design-icons.ts` | the outline icon set |
| `scripts/design-check.mjs` | the app CI check against raw look values |
| `scripts/design-codemod.mjs` | moves raw values in the app's CSS onto the nearest token step (dry run, `--write`) |
| `e2e/foundation/design-audit.ts` | design rules for the phone audit |

Import order in `main.tsx`: `shell.css`, `touch.css`, `motion.css`, `sheet.css`, `toast.css`,
`scroll-edges.css`, `design-tokens.css`, `design.css`, then the app's `brand.css` and its own CSS.

Layers, in this order (declared at the top of `design-tokens.css`):

```css
@layer theme, base, foundation, design.tokens, design.brand, design.a11y, design.components;
```

`theme` and `base` are Tailwind's (a preflight in `base` loses against every component),
`design.brand` holds the app's brand file (wrap `brand.css` in `@layer design.brand { … }`),
`design.a11y` the module's media overrides (more contrast, text size). The app's own CSS stays
unlayered and wins. A build that merges layer statements (Lightning CSS) keeps the first
declaration, so `shell.css` (pwa-shell), the first import, declares the same full order; an app
that imports something else first puts this statement at the top of that file. The matrix checks
the order in the built CSS.

**Build target (required).** The colours use `light-dark()`. Vite's default CSS target lowers it to
a fallback that ignores `data-theme` on an element, so a dark preview inside a light page (the kit)
stays light. Every app sets in `vite.config.ts`:

```ts
build: { cssTarget: ['safari17.5', 'chrome123', 'firefox128'] }
```

Why these versions (MDN compatibility data, 2026-12-21): `light-dark()` needs Safari 17.5, Chrome 123
and Firefox 120; `:has()` needs Firefox 121 and the menu's and info tip's `popover` Firefox 125, so 120
was too low; 128 also has `@property`. `@starting-style` (Firefox 129) and `text-wrap: pretty` (no
Firefox) stay extras that may be missing. Every place names the same list (`TestBuildTarget`).

The lab's matrix checks the dark kit preview against the build.

The working reference is the design lab, `examples/design-lab/` (below): every block in the
situations apps meet, four brands, light and dark, both tab bars, on the device matrix.

## Token levels

Everything is a variable and every number appears once ("keine Zahl doppelt im Code"). Each level
reads only the levels before it; tests in `frontendregistry/design_test.go` hold the rules.

| Level | Names | Who sets it |
|---|---|---|
| 0 Brand | `--brand-*` | the app's brand file, or the platform at run time |
| 1 Base | `--ds-size-*`, `--ds-gray-*`, `--ds-night-*`, `--ds-hue-*`, `--ds-ms-*`, `--ds-curve-*`, `--ds-ratio-*`, `--ds-raw-*` | the module only: the one place with literals |
| 2 Semantic | `--ds-space-*`, `--ds-radius-*`, `--ds-type-*`, `--ds-color-*`, `--ds-duration-*`, `--ds-ease-*`, `--ds-z-*`, `--ds-shadow-*`, `--ds-glass-*`, `--ds-text-scale` | the module; apps read them |
| 3 Component | `--ds-<component>-*` (`--ds-row-height`, `--ds-ichip-size`, `--ds-tabbar-style` …) | the module; an app may override them with tokens |

The length scale `--ds-size-*` has every whole px from 0 to 64 and every 4 px up to 128 (plus
the layout widths): an app's own artwork (a week strip, a timeline, a chart) reads the step of its
value. Spacing between things reads `--ds-space-*` (the 4 px grid), type `--ds-type-*`, radii
`--ds-radius-*`; a size that is not on the scale is a sign to use the next step, not a `calc()`.

`design.css` and the React code read levels 2 and 3 only: no literal length, duration, colour or
decimal (breakpoints in `@media` excepted; they cannot read variables and are checked against
`--ds-bp-*`).

**Lengths are px, not rem.** The design must not change when an app's root font size differs, and
browser zoom scales px anyway. Text size is a separate, explicit control (below). Decision taken in
the module; it keeps 44 px targets and the 20 px page margin exact on every device.

## Brand API

An app sets its brand once, on `:root`, in `src/brand.css` (the only app file allowed raw colours
and font names):

```css
:root {
  --brand-core: #1f6feb;        /* logo, active tab icon, primary button, chips */
  --brand-partner: #9aa6ff;     /* light partner: logo gradient, AI edge */
  --brand-text: #1557c9;        /* the core as text: ≥ 4.5:1 on page, surface and soft */
  --brand-soft: #e3edfd;        /* container tone */
}
```

| Key | Default | Notes |
|---|---|---|
| `--brand-core`, `--brand-on-core` | blue, white | on-core ≥ 4.5:1 on core |
| `--brand-partner`, `--brand-partner-end` | light partner | gradient of logo and AI edge |
| `--brand-text` | core | needs ≥ 4.5:1 on page, surface and soft |
| `--brand-indicator` | core | the core as a mark (dot, progress, tab underline, slider, chart series): ≥ 3:1 on page and surface (WCAG 1.4.11); a light core sets a darker one |
| `--brand-soft`, `--brand-negative` | derived / neutral | optional |
| `--brand-warning` (+ `-dark`) | amber `#8a5c00` (dark `#f0b43c`) | warning text and marks, ≥ 4.5:1 on page and box; a brand whose accent is amber sets another tone, else accent and warning read as one (lab Omni: `#983803`, dark `#efd551`) |
| `--brand-line-input` (+ `-dark`) | grey `#7c828b` (dark `#6f757e`) | field borders and the switch's ring, ≥ 3:1 on page and box; a brand with lighter dark grounds sets a lighter one (lab Omni dark `#86837b`) |
| `--brand-page`, `--brand-surface` | `#f2f3f6`, white | the page is a light tint, boxes (and in v1 the sidebar) are white with a line; the box must be at least 3.5 L* lighter than the page (dark: 6 L*; defaults `#0b0c0f` / `#1c1d22`), checked by the kit and the matrix (`lightnessGap`, `BOX_GAP` in `design-core.ts`) |
| `--brand-accent-2`, `--brand-on-accent-2` (+ `-dark`) | ink, white (dark: light ink, dark text) | second accent: the main action's surface (primary button, chosen chip, the main action on a tinted tile) once `--brand-accent2: on`; the app colour keeps logo, links, counts, marks and the active tab (Paper: black button, red accent) |
| `--brand-ink`, `--brand-ink-muted`, `--brand-ink-subtle`, `--brand-line`, `--brand-fill` | neutral greys | warm or cool neutrals of a brand (Omni: warm) |
| `--brand-raised` (+ `-dark`) | white (dark: lighter than the surface) | the floating layer only: toast, popover, menu, the capsule's lens (`--ds-color-bg-raised`). Not a second box tone: a box in a box takes `--ds-color-bg-nested`, a quiet fill inside a box `--ds-color-bg-fill` (at most two surface tones per screen) |
| `--brand-*-dark` | derived | `core`, `on-core`, `text`, `indicator` (default the dark core 30 % towards white: 3:1 on the dark box and on a track), `soft`, `negative`, `positive`, `surface`, `page`, `ink*`, `line`, `fill`, `raised` for dark mode. A lighter dark tone for marks goes into `indicator-dark`; `core-dark` keeps white text on it at 4.5:1; `negative-dark` (default `#ff6961`) and `positive-dark` (default `#4cc76b`) keep 4.5:1 as text and as a trend pill on `raised-dark` and on `fill-dark` over the page too: a brand with lighter dark grounds sets lighter ones (lab Omni, F177) |
| `--brand-shape`, `--brand-list`, `--brand-density` | `medium`, `flat`, `regular` | presets (below) |
| `--brand-surfaces`, `--brand-sel`, `--brand-accent2`, `--brand-elevation` | `v1`, `tint`, `off`, `flat` | presets (below) |
| `--brand-head`, `--brand-nav`, `--brand-content-max` | `outside`, `side`, 1360 px | desktop presets (below) |
| `--brand-font`, `--brand-font-display`, `--brand-font-numeric`, `--brand-font-adjust` | system stack | text, titles and hero figures, amounts (always tabular), `font-size-adjust` |
| `--brand-tracking` | `-0.011em` | letter spacing of body text, fields and buttons (`--ds-text-tracking`): tight for SF and Inter; a face drawn with its own spacing sets `0` (Omni with Manrope, else words run together at 100 % zoom) |
| `--ds-text-word-space` | `0em` | extra room between words for a face with a narrow space (Manrope `0.06em`) |
| `--brand-logo-radius` | `min(22%, 10px)` | |
| `--brand-tabbar-style` | `docked` | `docked` (default) or `capsule` (tab bar below) |
| `--brand-data-1` … `-8`, `--brand-data-N-text` | the module's series hues | a chart series a brand moves because it sits too close to its own colour (Finance's blue against series 1); `-text` is the slot as text on page and box (≥ 4.5:1), dark text is derived |

The kit (`/_kit` route with `<DesignKit />`) shows the palette and runs `checkPalette` on it.

### Platform override at run time

A platform may set the brand for every app it hosts without a rebuild: it serves
`/brand.json` (`{"--brand-core": "#0f7b6c", "--brand-font": "…"}`) and the app calls
`loadBrand()` from `design-core.ts` before the first render. `sanitizeBrand` passes only the
keys above with harmless values (a colour, a font list, a length, a `color-mix` of those, one of
the plain words such as `docked`; no `;`, braces, `url()`, `@import` or escapes; 240 characters
at most); `applyBrand` sets them on `<html>`, writes the presets as attributes and writes
`data-brand` (a `"name"` in the file, else the value already there, else `custom`), so
`profile-theme.js` takes the status bar colour from the page again. The platform's values beat the app's brand file
because inline style wins. Fonts named there must exist on the device or be served by the
platform; the module ships none.

### Fonts

The module's stack is the system font: SF on Apple, Segoe on Windows, Roboto on Android; on Linux,
where none exists, `Inter Variable`/`Inter` if the app ships it, then Noto Sans, Liberation Sans,
Arial (a bare `sans-serif` there picks the wide DejaVu). An app with its own face self-hosts it
(no third-party font host) and names it in its brand file:

```css
/* either a package (bundled by Vite as woff2, OFL fonts from @fontsource-variable/*) */
@import '@fontsource-variable/manrope/wght.css';
/* or @font-face with the app's own files */
@font-face { font-family: 'Example Sans'; src: url('./fonts/example-sans.woff2') format('woff2'); font-weight: 300 800; font-display: swap; }

@layer design.brand {
  :root[data-brand='omni'] {
    --brand-font: 'Manrope Variable', -apple-system, 'Segoe UI', Roboto, 'Liberation Sans', sans-serif;
    --brand-font-display: 'Bricolage Grotesque Variable', 'Manrope Variable', -apple-system, sans-serif;
    --brand-font-numeric: var(--brand-font-display);
  }
}
```

Keep a platform stack behind the face, use `font-display: swap`, and keep the line heights (fixed
px per size, not tied to the font). The lab does exactly this in `src/fonts.css` (Inter as the
Linux stand-in for the system font, Manrope and Bricolage Grotesque for Omni).

### Presets

Some brand choices switch whole token blocks; CSS cannot switch on a variable's value in every
browser, so they become attributes on `<html>` (`applyBrand` from a brand file, `applyPresets()`
from the CSS; the `Sidebar` calls it once; an attribute written in `index.html` wins):

| Brand key | Attribute | Values (default first) |
|---|---|---|
| `--brand-shape` | `data-ds-shape` | `medium` ("Knapp", the default: boxes, panels, tables, dialogs 10; buttons, fields, chips, segment, calendar sheet and icon chip 8; tags 6; hover and chosen surface 4, concentric: the box minus the hover inset 6), `sharp` ("Eckig" 6 / 4 / 4, hover 0), `soft` ("Weich" 18 / 12 / 8, hover 12; was 14 / 10 / 8 before v1.27), `round` ("Rund" 24 / 14 / 10, hover 18), `rounder` ("Sehr rund" 28 / 16 / 12, hover 22) (F164). Tokens `--ds-radius-surface`, `-control`, `-field`, `-segment`, `-lead`, `-hover`, `-tag`, `-max`; the docked phone sheet's top corners stay 46, a logo tile 22.5 % |
| `--brand-list` | `data-ds-list` | `flat` (white box with a 1 px line on the tinted page), `grouped` |
| `--brand-density` | `data-ds-density` | `regular`, `compact` |
| `--brand-head` | `data-ds-head` | `outside` (section head above the box), `inside` (head in the box, desktop; Omni) |
| `--brand-nav` | `data-ds-nav` | `side` (sidebar), `top` (a top bar on the content width; Omni) |
| `--brand-surfaces` | `data-ds-surface` | `v1` (sidebar white, the box tone, with a 1 px line; main on the page tone; boxes white; owner decision), `v2` (sidebar on the page tone, main white, boxes white with their line). Below 900 both are the tinted page |
| `--brand-sel` | `data-ds-sel` | `tint` (the chosen entry a soft brand tone, no ring), `bar` (plus a 3 px mark in the indicator at its start) |
| `--brand-accent2` | `data-ds-accent2` | `off`, `on` (the main action in `--brand-accent-2`) |
| `--brand-elevation` | `data-ds-elevation` | the shadow under boxes (F164), light mode only (dark keeps the box line, never a dark cloud): `flat` ("Aus", the default: the box line only; none in a grouped list), `raised` ("Leise": a 0.5 hairline at 6 % plus `0 1px 2px` 5 % and `0 10px 24px -10px` 16 % slate), `medium` ("Mittel"), `deep` ("Tief": a long drop, `0 26px 50px -18px` 26 %), `floating` ("Schwebend": the long drop in a cool grey, no line). A step draws in a grouped list too. The page ends at least `--ds-box-reach` below its last box (0 / 16 / 24 / 44 / 52), so no scroller cuts the shadow (audit `ds-shadow-clip`); the module's own side scrollers and clips (sheet body, disclosure, the panes of a split) keep `--ds-box-reach-side` beside it (0 / 4 / 8 / 18 / 24) |
| `--brand-chip` | `data-ds-chip` | `regular`, `large` (row icon chips `md`, the lead aligned to the top) |
| `--brand-sheet` | `data-ds-sheet` | `solid` (opaque sheet, no blur, a plain shadow and hairline), `glass` (the tint at 84 % over a 22 px blur, with sheen and edge; the system's reduced transparency and more contrast make it opaque again) |

The brand key of the surface preset is `--brand-surfaces` (plural): `--brand-surface` is the box
colour. `PRESET_KEYS` in `design-core.ts` maps each preset to its key.

There is no chip preset: chips follow `--ds-chip-*` tokens and the shape.

**A person's choice (F164).** Radii and shadow are also the person's: the profile module's
`/settings` page has a group "Darstellung" (light and dark, "Rundung", "Schatten"; `LookPicker`,
five steps each as small pictures, the app's own step named in the head). A choice applies at
once, is kept per app and device (localStorage `profile.shape`, `profile.elevation`) and is set
before the first paint by `profile-theme.js` as `data-ds-shape-choice` / `data-ds-elevation-choice`
on `<html>`; these win over the brand's preset (`data-ds-shape`, `data-ds-elevation`), which stays
the app's default. Picking the app's own step removes the choice. Attributes, not inline styles:
nothing for the app's CSP to allow.

### Palette choice

Each app keeps its own colour (Paper red-orange, Finance blue, Omni amber …) at the balanced
level: accent on the active tab, primary actions, marks (indicator, progress, dots), counts and
links; neutral surfaces and ink elsewhere. Section heads are in ink (`--ds-section-color`, default
`var(--ds-color-text)`, owner decision); only their count is in the accent. An app that wants
coloured heads sets `--ds-section-color: var(--ds-color-text-accent)` in its brand file. Kids' games are excluded: they keep their own playful
look and use only the look-neutral modules.

## Light, dark and text size

Every semantic colour is `light-dark(light, dark)`. The mode follows `color-scheme`:

- light by default (an app without `data-theme` stays light: dark mode is opt-in per app),
- `data-theme="dark"` on `<html>` or any element (a dark preview inside a light page),
- `data-theme="system"` follows the system.

The `profile` module's `profile-theme.js` sets `data-theme` before the first paint from the
person's stored choice (`profile.theme`: `auto|light|dark`) and keeps the inline `color-scheme`
in step with `data-theme`, whoever changes it; an app sets neither `color-scheme` nor a second
`data-theme` of its own. Dark mode in an app:

1. The app's default goes on `<html data-theme="…">` in `index.html` (`light`, `dark` or
   `system`); the person's choice overrides it.
2. `<meta name="theme-color" content="#f6f7f9" data-light="#f6f7f9" data-dark="#0d0e11"
   data-from="body" />`: the first paint uses `data-light`/`data-dark` (the page tones of the
   brand), then the meta follows the body's computed page colour whenever `data-theme` or
   `data-brand` changes. With `data-theme="system"` the status bar follows the system too.
3. `<script src="./profile-theme.js" data-query-key="theme">` in `<head>` before any stylesheet;
   `data-query-key` lets a preview or test open `?theme=dark` without storing it.
4. Settings write through the profile store (`useTheme()`, `profile.theme`), not `data-theme`.
   `<DesignKit theme={…} onThemeChange={…} extra={…} />` shows its mode switch only with these
   props (`extra`: the app's own content right after it, e.g. look switches) and
   writes through the app.

**An app with its own theme switch** (no `profile` themes yet, e.g. a stored choice of its own):
it writes `data-theme` (`light`, `dark` or `system`) on `<html>` before the first paint; that is all
`design` reads. Keep the theme-color meta in step (or load `profile-theme.js`, which follows
`data-theme` whoever writes it), and move to the profile store when the app adopts `themes`.

**Theme in tests and screenshots:** the person's stored choice comes from the server profile
(`/api/me` → `settings.extra.theme`) once it has loaded and beats a `profile.theme` in
localStorage; a fixture without it falls back to the default. A dark screenshot either serves a
fixture with `settings.extra.theme: 'dark'` or opens `?theme=dark` (works only where
`profile-theme.js` has `data-query-key`).

Text size: `:root[data-text-size='large']` raises `--ds-text-scale` to `--ds-ratio-text-large`
(1.1875, i.e. 16 → 19, roughly two steps of iOS Dynamic Type). Type and line heights grow,
spacing and targets stay. The design audit runs with it (lab: `text=large`).

## Components

Every class works without React; the React components render exactly that markup.

| Area | React | Classes |
|---|---|---|
| Shell | `TopBar` (tools, actions), `LargeTitle`, `useLargeTitle`, `PageProvider` + `PageHead` + `PageTopBar` + `PageFooter` (a head and foot the page renders), `Logo`, `HeadButton`, `TabBar`, `MoreSheet`, `Sidebar` (item `count` or `dot`), `SidebarProfile` | `.ds-topbar`, `.ds-largetitle`, `.ds-dock` + `.ds-tabbar` + `.ds-tab`, `.ds-sidebar` |
| Page | `PageLayout` (main, aside, start, `variant="detail"`), `SplitView` (narrow, wide, `detailScroll`, `detailFoot`, `panes`), `Stage` + `StageControls` + `Inspector` (a picture, map or canvas with floating controls and a non-modal detail panel; `lead`, `window`), `Stacks` (columns balanced by height), `Table` (column `width`), `useBreakpoint` | `.ds-layout`, `.ds-split`, `.ds-cols`, `.ds-table`, `.ds-form-col`, `.ds-measure`, `.ds-stack`, `.ds-flow` (block spacing of app blocks), `.ds-stage`, `.ds-inspector`, `.ds-desk-only`, `.ds-phone-only` |
| Lists | `Group` (`foot`, `choice`: a radiogroup of `Row option`), `Row` (swipe, actions, after, more, `endAction`, `check`, `toggle`, `selected`, `option` + `disabled`, `select`, `checkButton` (`color`, `paused`, a mark without `onToggle`), `tags`, `middle`, `metaLine`, `actionsLast`), `SectionHead` (count, info, action, total, fold, `icon`, `status`, `hint`), `MonthHead`, `DayHead`, `KeyValue` (`dense`), `MediaTile` + `Shelf` + `TileGrid` | `.ds-group`, `.ds-row`, `.ds-section`, `.ds-monthhead`, `.ds-dayhead`, `.ds-kv`, `.ds-media`, `.ds-shelf`, `.ds-tilegrid` |
| Figures | `Amount`, `StatBand` (`inline`, `loading`, figures with `href`/`onClick`/`context`/`icon`/`aside`/`action`/`wide`/`loading`), `Ticks`, `Figure` (label, inline period, value), `Spark`, `Progress`, `Hero`, `useChartPalette` (canvas charts); in `DesignChart.tsx` `LineChart` (axes, gaps, `compare`, `onRead`, `masked`), `Bars` (`goal`, `parts`, `onPick`), `ShareBar`, `Legend` (`onToggle`), `ProgressRing` | `.ds-amount`, `.ds-stats`, `.ds-figure`, `.ds-spark`, `.ds-progress`, `.ds-hero` |
| Marks | `IconChip`, `Initials`, `Avatar`, `Badge`, `Status` (`pill`), `Stamp`, `Icon`, `CalendarLead`, `PageLead` | `.ds-ichip`, `.ds-initials`, `.ds-avatar`, `.ds-badge`, `.ds-status`, `.ds-stamp`, `.ds-datelead`, `.ds-pagelead` |
| Input | `Button` (`variant="text"`), `ButtonRow`, `ButtonLink`, `TextAction` (`wrap`), `IconButton` + `CloseButton`, `SwitchButton` (a button that switches, `role="switch"`), `Field` (`action`), `NumberField` (numbers and amounts: `decimals`, `integer`, `invalidText`), `AddField` (`value`/`onChange`, `optimistic`), `Stepper`, `FieldRow`, `TextArea`, `Select` (native, `bare`), `SelectField`, `ChoiceCards` (pictures or an option `icon`; `compact` with a 12 px hint, `allowEmpty`), `ActionTiles` (one-tap entries, not a choice), `Slider`, `Disclosure` + `DisclosureGroup`, `Segment` (inline, `floating`, `stacked`, option `icon`), `ViewSwitch` (segment on a phone, text tabs beside the sidebar), `Search`, `ChipRow` (`wrap`, `single`) + `Chip`, `Tabs` | `.ds-btn`, `.ds-iconbtn`, `.ds-buttonrow`, `.ds-field`, `.ds-input`, `.ds-choices`, `.ds-fieldrow`, `.ds-segment`, `.ds-search`, `.ds-chips`, `.ds-tabs` |
| Overlays | `Sheet` (`foot`: buttons stacked, or a `ButtonRow`), `ListSheet` (option `hint`), `ContextMenu` (`sections` with titles, `checked` entries), `Lightbox`, `InfoTip`, `Toasts`, `ActionBar` | `.ds-sheet`, `.ds-menu`, `.ds-popover`, `.ds-toasts`, `.ds-actionbar` |
| AI and states | `KiPlace`, `SuggestCard`, `WorkPlan`, `ApprovalCard`, `ChangeList`, `Banner` (a standing notice), `EmptyState`, `Skeleton`, `SkeletonGroup`, `Prose` | `.ds-ki`, `.ds-suggest`, `.ds-plan`, `.ds-approval`, `.ds-changes`, `.ds-banner`, `.ds-empty`, `.ds-skel`, `.ds-footcol` (footer content on the column's edges) |

Rules the components keep:

- The nav is the last flex child of the shell and never `position: fixed`; `--shell-nav-height`
  and `--shell-footer-height` (pwa-shell) place toasts above nav and footer.
- Glass (`backdrop-filter`) only on the floating layer: tab capsule, collapsed header band, sheet.
- Every movement under `prefers-reduced-motion: no-preference`.
- Icon chips are filled (outline only for "planned"); a brand with a calm look uses
  `color="neutral"` (Omni).
- Icons: `registerIcons({ name: '<svg inner markup>' })` adds an app's glyphs; every `icon` prop
  also takes a React element (`<MyIcon />`, type `IconLike` = name or `ReactElement`; not any
  `ReactNode`: a string is read as a name). An unknown name warns in development. Give an own
  stroke icon the class `ds-i` (`<MyIcon className="ds-i" />`): every slot (sidebar, tab, tile,
  button) then sizes and strokes it like the module's glyphs, without CSS in the app. A "look
  here" mark on a sidebar entry is `dot`, not a dot drawn into the icon.
- Page head from the page: an app whose route components draw their own title wraps the
  `AppShell` in `PageProvider`, puts `<PageTopBar />` in the `topBar` slot and renders
  `<PageHead title=… count=… actions=… back=… />` in each page, before its `.ds-content` or as its
  first child (the head then takes back the content's side padding: title and boxes keep one
  edge). `PageHead` follows the scroller like `useLargeTitle` and tells the bar its title
  (`barTitle` for a short form), back and collapse. The lab's `states` route does this.
- Page foot from the page: a route that needs the phone's action bar (a form's Save) renders
  `<PageFooter><ActionBar phoneOnly>…</ActionBar></PageFooter>` itself; with the function form
  of `PageProvider` the shell gets the slot only while a page asks for it:
  `<PageProvider>{({ footer }) => <AppShell footer={footer} topBar={<PageTopBar />} …/>}</PageProvider>`.
  The bar lands in `.app-shell-footer` (above the tab bar, the content clears it), the handlers
  stay in the page: no save refs, no route checks in the shell. The lab's form route does this.
- Page changes in a view transition (`viewTransition()` from `motion`, or the app's own): the
  shell stays put. While a transition runs, the module names the sidebar (`ds-sidebar`), the top
  bar (`ds-topbar`), the footer (`ds-footer`), the tab bar slot (`ds-nav`) and the page's large
  title (`ds-title`, one per page); their groups sit above everything the page names, show the new
  state at once and neither fade nor morph, so no old title shows through and no content shows
  over the bars. An app names only its content (`:root:active-view-transition .frame
  { view-transition-name: page }`, never the scroller, motion rule 5) and animates that. It does
  not name, fade or morph the shell parts itself (an old `rail` or `nav` group goes), and does not
  give a selection mark inside the page a standing name (a named pill becomes its own group above
  the page and covers its own label while the page fades). The module keeps the root cross-fade
  and every group's move at `--ds-duration-fast` (140 ms); an app's content animation stays as
  short. A switch inside a page (segment, route tabs, chips, search) starts no transition: the
  router checks where the change came from, `from?.closest(IN_PAGE_SWITCH) ? update() :
  viewTransition(update)` (`IN_PAGE_SWITCH` from `Design.tsx`); head, segment and search stay
  and the list changes at once. Lab: `?vt=page`.
- Views that are routes: `Tabs` whose items all carry `href` render a `nav` of links (the current
  one `aria-current="page"`, the same underline) instead of a tablist; pass `link` for the app's
  router link (`({ href, className, children, 'aria-current', onClick }) => <Link …/>`).
  `ViewSwitch` passes `href` and `link` on. The lab's `states` route shows it.
- Charts to read values from (`DesignChart.tsx`, own SVG): `LineChart` for one course and a
  comparison, `Bars` for sums per day or month. The finger reads sideways (`touch-action: pan-y`: up
  and down scrolls), `onRead` moves the figure above; a missing value is `null`. Another period of the
  same course zooms (`--ds-duration-slow`), labels move with their values; for that the longer period
  keeps the shorter one's days. Slots 3 and 4 never stand side by side.
- Charts on a canvas (ECharts): `useChartPalette()` gives `series` (data 1–8), `seriesText`,
  `other`, `accent`, `ink`, `inkMuted`, `line`, `surface`, `page`, `positive`, `negative` as hex
  and reads them again when mode or brand change; `chartPalette(scope)` and `toHex()` in
  `design-core.ts` are the same without React. No app keeps its own copy of the hex values; a
  brand moves a series with `--brand-data-N`. The kit shows the series as the chart gets them.
- Data by meaning: money in, money out, a stock or net, a debt or rest take
  `--ds-color-data-positive` (green), `-negative` (warm, not the alarm red), `-neutral` (blue),
  `-muted` (grey), each with `-text`; `chartPalette().data` gives them as hex. They are fixed to
  their hue (brand keys `--brand-data-positive…`), so a new slot order never turns income orange.
  Never by colour alone: side, sign or legend say it too.
- On a data fill a glyph alone is white at 3:1 or more (`--ds-color-data-N-on`); words or letters
  on it (`Initials` with `fill`, an `IconChip` with `text` and a data `color`, the warning swipe
  action) take the fill a shade darker (`--ds-fill-text-shade`, 16 % towards black), where white
  holds 4.5:1 on every series. Hover on the main action darkens in both modes (white on the
  lighter dark-mode hover fell to 3.99:1).
- The neutral ladder is ordered in both modes: page, box, fill, separator, box edge, field border,
  then the inks (dark: each step lighter; the box edge is the separator a step lighter,
  `--ds-raw-line-box-dark`).
- A row's block padding `--ds-lead-block` is 10, off the 4 grid on purpose: the 28 chip centred in
  the 48 row, the same 10 as `--ds-lead-air`. Icon sizes are five slots on the length scale (16,
  18, 20, 22, 28), not spaces; tab bar, Back and the empty state have their own.
- Hover and selection surface: 6 from the box's sides, top and bottom, 4 between rows, its radius
  concentric (the box's minus 6). A lead that fills the row (calendar leaf, page preview,
  initials, chips from 40) has the same air to it at the side as above and below
  (`--ds-lead-air`); audit `ds-lead-air`.
- Text actions side by side: 16 text to text, surfaces 8 apart, the first on the text edge;
  audit `ds-action-gap`.
- Navigation motion by kind: tab, segment and page switches on touch happen at once; a push or
  pop lets only the incoming page enter (no snapshot, the shell stays painted in every frame);
  a short cross-fade only with a mouse outside WebKit (`viewTransition(update, { kind })`).
- Sheets never scroll sideways; audit `ds-sheet-overflow`.
- Menus, popovers and sheets close on a second tap on their trigger, on Escape and on a tap
  outside, without reopening.
- Sliders: the value large next to the label, a scale under the track (min, max and round steps
  under the thumb's centre, a marked standard in bold), −/+ for fine steps. The value moves
  locally and is saved once when the gesture ends; nothing jumps back while the save answers.
- Disclosures: a box that opens in place (icon chip, title, summary while closed, a turning
  chevron); several are one box with separators. Every hover or selection surface near a box
  corner is concentric with it; audit `ds-hover-radius`.
- Title actions: centred on the title's first line, also when it wraps (page head and detail
  head; the page head's logo too); under the title only when it is too narrow. They end on the
  panel's right content edge with its boxes and tables (a page head: the content; a detail head:
  its column or pane); only running text ends earlier. Audit `ds-head-actions` (±2).
- Long lists: `Group long` skips rows off screen until they come near (`content-visibility`,
  `--ds-row-estimate`) from the 25th row on: the first screen is drawn at once, so nothing under
  it moves when an estimate meets the real height. Only for lists of 50 rows and more; a sticky head inside the page sits at `top: var(--ds-sticky-top)`.
- `LargeTitle lead`: a sentence that explains the page, under the title on a reading measure.
- Top bar on a phone: the band's title is centred where it fits between equal margins; a longer
  one fills the room between Back and the actions from the start and ends in an ellipsis
  (`TopBar` measures them, also when actions or the title change later, into `--ds-topbar-need`,
  `-start`, `-end` and `data-title-fill`); it never runs under a button (audit `ds-head-overlap`).
  Nothing to do in the app.
- Tab bar (docked): the mark on top of the chosen tab is one element that slides to the next tab
  (a transform, `--ds-duration-spatial`, none under reduced motion), the tab's colour follows in
  `--ds-duration-fast`; the accent tab carries its own pill and no mark. The chosen label turns
  bold (`--ds-tab-label-weight` 500, `--ds-tab-label-weight-active` 700) without moving a
  neighbour: every label reserves its bold width with an invisible copy of its word
  (`data-label`; audit `ds-tab-shift`). The bar belongs to the shell that stays during a page
  transition.
- Sidebar: the chosen entry's surface is one pill (`.ds-sidebar__pill`, the soft brand tone) that
  slides to the next entry (`--ds-duration-spatial`, none under reduced motion); the chosen entry
  is ink and 600. Under the pointer an entry turns ink and 600 too (`--ds-sidebar-weight-hover`)
  on the hover surface; in a top bar (`--brand-nav: top`) the entries keep their weight on hover
  (they are as wide as their words) and the chosen one keeps its own surface.
- Sheets: the foot is the sheet's own surface (no band in another tone, no button shadow); a line
  under the head and over the foot only while the body scrolls under them; the bottom space once
  (16 or the safe area). On a phone one main action, full width (`<Button variant="primary"
  block>`), the × in the head cancels, so no second "Cancel" button; several actions are a
  `ButtonRow` (right-aligned by content from 744). The height follows the content (`tall` for the
  large stop). `lead` (an IconChip) and `subtitle` (one line) go in the head. Audit
  `ds-sheet-foot`. Lab: `sheets`, "Formular-Sheet" and "Info-Sheet".
- Dialogs (the module's and an app's own) show no focus ring round themselves when they take focus
  on open; the ring is on their controls (`:focus-visible`).
- Date and time fields keep the field's width and height on iOS Safari (no native look, text from
  the start); audit `ds-field-overflow` catches any field wider than its box.
- Logo (`LargeTitle logo`, `Sidebar brand.logo`): decoration, not a link (36 px, below the 44 px
  target); the way home is the first tab or sidebar entry.
- Top bar instead of the sidebar (`--brand-nav: top`, Omni): the same `Sidebar` component renders
  as a bar over the content from 900; give it the main destinations only (one section, no
  titles), the profile in `foot`. The shell's `TopBar` then shows only on detail pages
  (`mode="bar"`); the page's `LargeTitle` stays. `data-ds-nav="top"` also goes on `<html>` in
  `index.html`.
- `ViewSwitch` items take `id` (as `Tabs`) or `value` (as `Segment` options).
- Own tables: inside `.ds-table-wrap`, cells with `data-drop="1"`/`"2"` step aside below 740/620
  container width as in `Table` (`--ds-cq-table-1`/`-2`); other thresholds are the app's own
  container query.
- Sidebar entries: `count` (a pill, `countTone: 'badge'` for attention) or `dot: { label, tone }`
  (a mark without a number, `accent` or `warning`, where the count sits; the label is spoken).
- Accent tab (`TabItem.accent`, Paper's Scannen): a pill in the core colour; in the docked bar it
  reaches 4 above the icon line (`--ds-tab-docked-accent-height`) and none below, so all labels
  stand on one line. The lab shows it with `?tabaccent=on`.
- One control height per page: field, select, segment, search and buttons share `--ds-control-lg`
  (44 on touch, 36 with a mouse); small controls `--ds-control-sm`.
- Amounts: Swiss grouping with `’`, real minus, tabular figures; a three-letter currency code
  stands before the number (`CHF 84.60`), a symbol after it (`84.60 €`); `unitFirst` overrides.
- Targets 44 px on touch (a small button's hit area grows with `::before`); text at least 8 px from
  the side of its box; page margin 20 px on phones.
- Rows: the lead starts at `--ds-lead-inset`, every row of a group shares one text edge, separators
  start there; hover, pressed and focus are one inset surface over the whole entry (row, action
  line, end button), hover only with a mouse; a chevron only with `more` or `chevron`.
- Section heads are as high as their compact action (`--ds-section-head` = `--ds-control-sm`: 36
  on touch, 28 with a mouse) whatever they hold (an action with an icon, a sum in a display face,
  a fold, an info button); everything in them is centred on the title line. Nearness: a head
  belongs to the box under it. The title's text keeps `--ds-section-to-group` (8) to its box (a
  head with a compact button at least `--ds-section-action-air`, 4, from button to box); the box
  above keeps `--ds-section-gap` plus the head's own air (24 to 32 to the title). Audit
  `ds-section-proximity` (title to its box at most 12, the box above at least 20 and twice that;
  the head not taller than `--ds-section-head`). The title's line sits in the head's height, so a title on two lines keeps
  the same air to its box; the end (sum, action) sits beside the first line and moves under the
  title, right-aligned, only when it does not fit beside the title's longest word (no word is
  squeezed); title, count and sum share a
  baseline. An action that does not fit beside title and count goes into the box's foot
  (`Group foot`: e.g. "Take as focus" filled and "Adjust" quiet, Omni today) or becomes a round
  `HeadButton`. The foot's buttons stand in one row by their words, from the text edge; on a
  phone (under 744) from the row padding, so a longer label keeps its room. A count
  never makes a head taller (regular and large). A filled button (`primary`, `ink`, `tinted`) in a section head is drawn as
  `secondary`: no main button in a head. A fold chevron follows the title, so the title stays on
  the content edge. Inside the box (`--brand-head: inside`) every head is `--ds-section-head`
  plus 8 high, the title 4 above its line's centre.
- Row weights are tokens: `--ds-row-title-weight` (500), `--ds-row-title-weight-unread` (600),
  `--ds-row-subtitle-weight` and `--ds-row-meta-weight` (400); Omni sets 700 / 600.
- Hover, chosen, focus (round 2): hover is a neutral 4 % (dark 6 %) surface, inset 4 on all four
  sides with the hover radius, only with a mouse; the chosen entry (`selected`) is a soft brand
  tone (`--ds-color-bg-selected`, 70 % of `--brand-soft` in the surface) without a ring; with
  `data-ds-sel="bar"` a 3 px mark at its start. The ring belongs to keyboard focus
  (`:focus-visible`) only. The separators above and below a chosen entry step aside. An app may
  still set a ring (`--ds-selected-ring`, `--ds-selected-ring-color`); an unread dot sits between
  the surface's edge and the lead. Sources: Apple HIG, focus and selection (a highlight in lists,
  a ring for fields) https://developer.apple.com/design/human-interface-guidelines/focus-and-selection ;
  web.dev, style focus (`:focus-visible`) https://web.dev/articles/style-focus ; Red Hat,
  focus indicators https://ux.redhat.com/foundations/interactions/focus-indicators/ .
- Titles never hyphenate (`hyphens: manual` on page, section, row and detail titles): "Wasser-
  gebühren" breaks at its own hyphen or not at all.
- Box in a box (a group, key-value or table in a panel or in a split detail): the inner box takes
  the page tone (`--ds-color-bg-nested`) with the box line, the same L* step as a box on the page,
  never a third tone.
- At most two surface tones on a screen (page tone and box white). An AI suggestion follows it
  too: white on the page, the page tone inside a box, the ordinary hairline; the brand colour is in
  its icon and its main button. The collapsed header band is opaque in the page
  tone with a hairline (no glass, nothing shows through), like the docked tab bar.
- Buttons on a tinted surface (`SuggestCard`, any `.ds-on-tint`): the main action filled in
  `--ds-color-primary` with its text colour (a tinted button would vanish in the tile), the second
  a clear text button (`variant="text"`: ink, semibold, a 1 px line in the brand tone). The matrix checks button to
  tile ≥ 1.3:1 and text AA.
- Forms: `FieldRow` puts fields side by side (columns from `--ds-fieldrow-min` 220, one under the
  other below that): label, field and help each sit on a row of their own (CSS subgrid), so the
  fields of a row share their top edge and a help text under one of them moves nothing. A textarea
  keeps 12 inside on all sides. `ButtonRow` holds a form's actions: on a phone they share the width,
  from the tablet on they are as wide as their words, at the end. From the tablet on no button
  in the content is full width (`block` is a phone thing; the action foot ends on the right).
  Sources: Carbon forms (labels on top) https://carbondesignsystem.com/components/form/usage/ ;
  PatternFly form guidelines (helper text with its input)
  https://v5-archive.patternfly.org/components/forms/form/design-guidelines ; Volvo input fields
  (top labels let side-by-side fields line up) https://designsystem.volvocars.com/web/components/input-fields/design/ .
- Numbers and amounts (v1.33): `NumberField` (a number in, a number out), never `<input type="number">`.
  A native number input drops a typed comma ("12,5" became 125 in Chromium and in WebKit de-CH, and
  `1'234.50` became nothing, both without an error); an iPhone with region Germany types only a
  comma. The field is text with `inputmode="decimal"` and reads every keyboard through
  `parseNumber` (design-core): apostrophes and spaces group; with '.' and ',' the last is the
  decimal mark; a mark that repeats groups by threes; a single mark is the decimal mark except the
  locale's own group mark before exactly three digits (de-DE "1.234" is 1234; de-CH, grouping with
  ’, reads "1.234" and "1,234" as 1.234). Text that is no number stays in the field with
  `invalidText` and `aria-invalid`, it is never cut down to a number. Left, the field shows the
  number grouped (`formatNumberInput`: at least `decimals` digits, never fewer than typed, so
  nothing is rounded away). `Field type="number"` still works for old code: it renders the same
  text input and hands the app `target.value` as the plain number text ("12.5", "" when it is no
  number), as a native number input would. Apps that read numbers themselves use `parseNumber`.
- Controls that switch themselves off while used (the stepper's − at its minimum, a busy button)
  take `aria-disabled`, not `disabled`: a disabled button drops the focus to the page. `Button
  busy` takes no second press (click, Enter, a form's submit) and keeps its full colour.
- `SelectField options={…}` with `value` as the key shows the option's label; the button's name is
  the label and the shown value, help and error are linked to it.
- `Table onRow`: every row is a Tab stop with a focus ring, Enter and Space open it.
- Options in a form (`Group` of rows to tick) are `Row select` (a pick: the check at the end, the
  title stays); `Row check` is a task, its checked title is struck through.
- Status: `Status pill` is a tinted pill in the status colour without a frame (a detail's state);
  a frame (`Stamp`) reads as a button and is only for a stamp. The pill's text is its tone mixed
  into the ink (`--ds-status-pill-mix`, 72 %), so it keeps AA (4.5:1) on the tint in every brand,
  light and dark; the matrix checks it.
- Tables lay out fixed: `TableColumn.width` (`date` 112, `amount` 128, `short` 120, `medium` 180,
  tokens `--ds-col-*`) goes into a `<colgroup>`; two tables of one kind (December, October) line up.
  The column without a width (the title) never gets narrower than `--ds-col-title-min` (200): a
  column with `drop: 1` steps aside below `--ds-cq-table-1` (740, the sum of the columns), one with
  `drop: 2` below `--ds-cq-table-2` (620); `.ds-table-wrap` is the query container (iPad landscape
  beside the sidebar keeps date, title and amount).
- Below 360 px a row's end column takes a third (`--ds-row-end-max-narrow`) and a title gets three
  lines, so a title wraps before it is cut.
- Figures: a stat label never hyphenates (`hyphens: manual`); a figure's tools (inline segment)
  end on the amount edge like section heads; a spark ends `--ds-spark-end` inside its box, so the
  end dot stays whole.
- Floating on a picture (`Stage`): a control carries its own opaque surface (`Segment floating`:
  a raised track `--ds-segment-float-track` with `--ds-segment-float-shadow` and a tinted thumb;
  `.ds-float` for buttons; `SwitchButton floating`), never a see-through fill: its words keep
  4.5:1 on light, dark and colourful pictures (the lab measures each option on all three). This
  follows the iOS floating material (Liquid Glass keeps its content legible by adjusting to what
  is behind it) and Material 3 floating toolbars (an opaque container colour with elevation); a
  web blur cannot adapt its tint, so the opaque surface is the dependable form. Sources:
  https://developer.apple.com/design/human-interface-guidelines/materials ;
  https://developer.android.com/reference/kotlin/androidx/compose/material3/FloatingToolbarDefaults .
- A switch as a button (`SwitchButton`): the whole button toggles, it reads as a switch
  (`role="switch"`, `aria-checked`) and shows a small switch at its end, as a switch list tile
  does (Flutter `SwitchListTile`, Compose `toggleable(role = Role.Switch)`); a button whose state
  is only its variant does not say it is on.
- `Inspector`: details beside a stage, not a dialog (no scrim, no focus trap; Escape closes); on a
  phone at most half the stage high at its bottom (`--ds-inspector-max-phone`), from 900 a card at
  its right (`--ds-inspector-width`). `lead` puts a mark before the title; closing, the last
  content fades out (`--ds-duration-effects`, none with reduced motion). `window`: one panel for
  several stages of a page, fixed at the window's edge (from 900 at the bottom right, as high as
  its content and at most half the window, `--ds-inspector-max-window`, so the stage's bars and
  chips at the top stay free and a long detail scrolls inside; on a phone above the tab bar and the
  footer in its stop's height from the first frame, details that fill in later move nothing, `fit`
  for a short detail as high as its content; the page's scroller ends above it, so the stage
  shrinks with it); while it is
  there `<html data-ds-inspector>` sets `--ds-inspector-room` and stage controls keep clear of it.
  `rest`: what the panel shows while nothing is chosen (figures, a hint; Apple Maps' and
  Material's standard bottom sheet at their resting height); `stops` (below 900): a medium and a
  large height (`--ds-inspector-stop-medium`, `-large`, as the medium and large detents of an
  undimmed iOS sheet), the grab line a 44 button that switches them. Inside, the page margin.
- Sheets on a phone are docked (v1.25, owner decision): the bottom edge and the sides of the
  screen, only the top corners round (`--ds-sheet-radius`), the tab bar under the scrim, the home
  indicator's room inside the sheet (the foot, or the body's end without a foot). This is the iOS
  sheet at its large detent and the classic iOS sheet; iOS 26 lets partial-height sheets float
  inset with a gap (https://developer.apple.com/design/human-interface-guidelines/sheets ,
  https://nilcoalescing.com/blog/PresentingLiquidGlassSheetsInSwiftUI). A floating card read as
  "does not cover the shell" in the review, half-visible tab labels under it. From 744 a sheet
  stays a centred dialog. `--ds-sheet-inset`, `--ds-sheet-gap` and `--ds-sheet-radius-bottom`
  bring the floating card back for an app that wants it.
- Booking rows (finance, Finanzguru-calm): `Row metaLine` (`true`: only the subtitle) puts the
  name and the amount on the first line and the category under both to the row's end on a
  phone; with `middle` (the purpose, up to two lines, `--ds-row-middle-lines`) from 744 the
  middle and the amount stand centred beside name and category. Income: `Amount signed
  tone="positive"`; new: `unread` (the dot in the inset; marking read is a `swipe` action).
- Check buttons in a person's colour (`checkButton.color`, a value of the data or a token), a
  paused task (`paused`: a dashed ring with a pause sign, no button), a done entry that cannot be
  taken back (no `onToggle`: a mark) and a history row (`done` with `onToggle` takes it back).
- `Group choice`: `Row option disabled` is dimmed, `aria-disabled`, not chosen by a tap; arrow
  keys skip it. Say why in the subtitle.
- `ChoiceCards compact` with `hint`: the tile keeps the words 8 from its edge, the hint is a
  12 px caption that may wrap. An option `icon` (a line icon) stands in icon size over the word
  instead of filling the picture square.
- `AddField value/onChange` (a draft per list kept by the app) and `optimistic` (empties at once,
  takes the next entry while `onAdd` runs; a rejected add puts the text back unless something
  new was typed).
- `StatBand`: a figure carries an `icon` in its label, a small chart at its end (`aside`: `Spark`,
  `Ticks`), one `action` (never inside the figure's link), `wide` (twice the share) and
  `loading` (placeholders at the final size; the band keeps its height). Its columns come from
  the count and the band's own width, never from the values or the window: two a row in a band
  narrower than `--ds-cq-stats` (552, a phone or a sheet; up to three plain ones in one), wider as
  many as fit at `--ds-stat-basis`; loading, the value's box (`.ds-stat__num`) already has its
  final place and height; a value wider than its column makes the band's values smaller
  together (down to 14 px, `--ds-stat-fit-min-22`) and wraps only below that; a context takes at
  most two lines, held from the start.
- `SplitView panes` (a reader beside its list, as in Mail): from 1024 list and detail are two
  columns as high as the window under the sticky edge, each with its own scroller and a hairline
  between them, no card; `listRef` reaches the list's scroller. The list pane keeps its position
  per history entry like the shell's main (`useScrollMemory(ref, enabled, name)`).
- `LargeTitle` fits its title before the first paint (in the frame's animation callbacks, so the
  frame's own layout is the only one; again when a Suspense boundary shows it anew, and before the
  paint on a text or count change; a head without logo and buttons reads no layout); a hidden head
  (width 0) keeps its fit. A count in the title never makes the title line taller.
- `AppShell` writes `--shell-nav-height` and `--shell-footer-height` before the frame's style
  recalculation (a slot that leaves 0, one that comes back its last height); a page switch that
  shows the tab bar and drops a footer restyles the document once.
- Toasts: a press on a toast's button while a field outside holds the focus keeps the focus in
  the field (the footer composer stays open, the toast does not move away under the finger).
- Settings page: `/settings` (or `#/settings`), a sidebar entry on a desktop, opened from the
  profile card; the first group is "Allgemein" (`ProfileSettings general`); Back with
  `phoneOnly`; the page is centred at the form width (`SettingsPage` marks the shell
  `data-ds-page="form"`, as `.ds-page--form`).
- Toasts fade out: the toast module keeps a dismissed toast with `data-leaving` while an animation
  runs on it; `.ds-toast[data-leaving]` fades it (none with reduced motion).

### Buttons: one right edge, one kind per level

Owner rule: buttons are not lined up in different ways.

- **One right edge per column.** Amounts, end buttons (`Row endAction`), chevrons, section-head
  actions and sums end on the amount edge (box edge minus `--ds-row-pad`); page-head actions end on
  the content edge. A chevron's glyph sits 4 px out by design (its own inner air).
- **One button kind per level.** The page head holds round head buttons (phone) or text buttons
  (desktop), never both; end buttons in a list are one kind and one size (`secondary`, small);
  an action line under a row holds text actions only.
- **One height per page.** Buttons in the page head, the top bar (`TopBar tools`, `actions`) and
  a detail head (`Hero actions`), and beside the sidebar every default button, are
  `--ds-control-lg` like search, field and segment (36 with a mouse, 44 on touch, also on an iPad
  with the sidebar); only the phone's action foot (`ActionBar`) keeps `--ds-control-xl` (50).
- **One gap.** Buttons in a row keep `--ds-action-gap` (8): page head, top-bar tools, action bar,
  section head, action line.
- Top bar: on a phone the bar keeps 8 px for round head buttons and its actions sit at the right;
  beside the sidebar its tools end on the content edge and the back button starts on it.
- The matrix checks the edges (±1.5), the heights and the kinds (`e2e/layout.spec.ts`).

### Tab bar: docked (default) or capsule

Owner decision: the bottom bar is docked for every brand (like the large shopping apps); the
glass capsule stays available as an option but is not used.

- `docked` (default): opaque surface over the full width, a hairline on top, 56 px plus the home
  indicator (`--ds-tabbar-docked-height` + `env(safe-area-inset-bottom)`); the icon sits 8 under the
  hairline (`--ds-tab-docked-pad-top`; round 2: it looked squeezed at the top); icons 26 px and
  outlined (`--ds-tab-docked-icon`), labels 12/500, the chosen one 700 (`--ds-tab-docked-label`), 13 with four tabs or
  fewer (`--ds-tab-docked-label-few`, `TabBar` writes `data-tabs`), fixed: like iOS the bar does
  not grow with text +2. A page from the More sheet marks More as active (`current` is no tab's
  id, or `more.active`). Inactive muted, active in the brand's text tone with a 3 px mark at the
  top edge over the icon (`--ds-tab-docked-mark-height`, colour `--ds-tab-docked-mark` = the
  indicator); the label may use the whole tab width. Side padding is
  `max(--ds-tabbar-docked-pad-inline, env(safe-area-inset-left/right))`. Two marks at an icon,
  both beside its top end and 2 px clear of the icon's box (`--ds-tab-docked-badge-overlap`, a
  negative overlap), so they never touch the icon: a badge (`TabItem.badge`, pwa-shell
  `NavBadge`) is a red pill (`--ds-color-badge`) for new items, as iOS does; a count
  (`TabItem.iconCount`, e.g. items in a cart) is a neutral pill. In the sidebar the same numbers
  are small pills in the brand's soft tone (`countTone: 'badge'`) or neutral, never red. The
  scroller ends above the bar; nothing is `position: fixed`.
- `capsule`: the floating glass capsule of direction F with the sliding lens.

Choose with `--brand-tabbar-style` (platform, `/brand.json`), `--ds-tabbar-style` on `:root`
(brand file) or `<TabBar variant>` (code). `TabBar` writes the result as `data-style` on
`.ds-dock` and follows token changes on `<html>` at run time. The page needs
`viewport-fit=cover` in the viewport meta, else `env(safe-area-inset-*)` is 0 on iOS.

The matrix checks at 320 and with text +2: labels not cut, side padding kept, bar opaque, counts
clear of the icon's box.

Sources: Apple HIG, tab bars (iOS bar 49 pt, labels under the icons, a badge for counts)
https://developer.apple.com/design/human-interface-guidelines/tab-bars ; MDN, `env()` and the
safe-area insets https://developer.mozilla.org/en-US/docs/Web/CSS/env() ; WebKit bug 190771
(insets need `viewport-fit=cover`) https://bugs.webkit.org/show_bug.cgi?id=190771 ; Material
bottom navigation (56 dp bar, 24 dp icons, labels always for 3–5 targets)
https://m1.material.io/components/bottom-navigation.html ; Material 3 navigation bar (80/64 dp,
active indicator) https://m3.material.io/components/navigation-bar/specs .

### Layers: what lies over what

| Layer | Token | Who |
|---|---|---|
| page content | `--ds-z-base` 0, `--ds-z-raised` 1, `--ds-z-above` 2 | rows, thumbs, a control over its neighbour |
| sticky inside the page | `--ds-z-sticky` 5 | sticky search, month heads |
| shell head | `--ds-z-header` 10 | `TopBar` band |
| shell nav and foot | `--ds-z-nav` 20, `--ds-z-footer` 21 | tab bar, sidebar, `ActionBar` slot |
| overlays | top layer (`<dialog>.showModal()`, popover), else `--ds-z-overlay` 1000 | `Sheet`, `ListSheet`, `ContextMenu`, toasts, profile menu |

An app's own overlay (a document viewer, a lightbox, a camera layer) is a `<dialog>` opened with
`showModal()` (the `sheet` module's `useSheet` does focus, scroll lock and Escape) or a popover:
the top layer lies above the whole shell wherever the element sits. A `position: fixed` layer
inside the page is fragile: any ancestor that becomes a stacking context (a transform, a filter,
`contain`, a view-transition name, an entrance animation) keeps it under the head and the tab bar,
whatever its `z-index`, and a low `z-index` loses anyway. If it must be a plain fixed layer, render it into
`document.body` (a portal) with `--ds-z-overlay`. The design audit checks every open dialog and
`[aria-modal]` layer: no shell part may lie on top of it (`ds-overlay`).

Sheets and dialogs are opaque: nothing shows through and nothing blurs behind them (the sheet's
fill is the glass tint at 100 %, `--ds-glass-filter-sheet: none`). Glass is a brand choice, off
by default: `--brand-sheet: glass` (preset `data-ds-sheet`) for translucent sheets, and the tab
capsule. The audit rule `ds-no-glass` reports any visible `backdrop-filter` and an open sheet,
dialog or `[aria-modal]` layer with a translucent fill; an app that chooses glass skips it.

### Desktop layout

Owner: the desktop must look good without much empty space. Rules (spec of the fix round,
measured against the current apps):

- Breakpoints (tokens `--ds-bp-*`, JS `BREAKPOINTS`): 360 narrow, 744 tablet (centred column 720,
  sheets as dialogs), 900 desk (sidebar or top bar, page head with actions, no tab bar), 1024 split
  (side column, list beside detail), 1240 wide, 1600 xwide, 1920 huge, 2400 full. Container widths `--ds-cq-aside` 820 and `--ds-cq-aside-start` 832 (on `.ds-content`) are the column sums the side column needs (a main that holds the narrowest table, date + title 200 + amount = 440, plus gutter and side column); `--ds-cq-table-1`/`-2` (tables), `--ds-cq-detail-2` 1180 (facts column at 520), `--ds-cq-detail-3` 1400 (third detail column) `--ds-cq-hero` 584 (detail head actions) and `--ds-cq-stats` 552 (four figures of a stat band) are sums too, a test checks each.
- **Content block** (owner, 2026-12-07, replaces "content on edge A, the rest free on the
  right"): head, main column and side column form one block up to `--brand-content-max` (1440)
  plus the page pads (`--ds-page-pad`: 24 at 900–1239, 32, 40 from 1600). Below the maximum it
  fills the room beside the sidebar; beyond it the block stands in the middle of that room, equal
  room left and right (`--ds-content-center` 1; preset `--brand-content-align: start`,
  `data-ds-align="start"`, keeps it on edge A = sidebar + pad). Title, tabs, figures and boxes
  start on the block's edge. `.ds-page--wide` (a matrix, a large table) takes the whole width
  beside the sidebar, `.ds-page--read` (one list or reading column) `--ds-content-max-read`
  (1080). The side column never sticks to the window edge; columns are one gutter apart (at most
  48). Reading text keeps its measure (`.ds-measure`, `.ds-prose`); more room inside the block
  means more columns (`.ds-cols`). The audit `ds-desktop-block` checks the centring (±8), that
  nothing runs past the window and the column gaps; the lab's matrix runs 1440, 1920 and 2560.
- **Page head**: title 28 in a 56 px head, actions on the right (text buttons, one kind).
- **Overview**: `PageLayout` main `1fr` + side column `--ds-aside-w` (360), gap `--ds-gutter`
  (20, 24 from 1600), from 1024 once the main keeps a 420 column beside it (`.ds-content` is the
  query container: content >= 820, a main that also holds the narrowest table, so from 1180 beside
  the sidebar, from 1024 without one); below,
  the side column follows the main. Without side content the
  main takes the full width. `start` puts a 372 side column on the left (Omni today) once it
  stands beside the main; under it (phone, narrow tablet) the main comes first.
- **Columns of boxes** (`.ds-cols`): a second column only where each keeps `--ds-cols-min` (420),
  so a row keeps its title, meta line and amount on one line each. Beside the sidebar and a side
  column that is from about 1600; at 1440 the main column holds the boxes one under the other
  (most urgent first) and the side column stays beside it. A matrix test checks the demo
  overviews at every desktop width: no cut meta line, no wrapped row title. Boxes of different
  height go in `Stacks` (columns balanced by height): each section (head and box) stays whole and
  goes under the column that ends highest, every column starts level at the top, no hole under a
  short box beside a tall one. `.ds-cols--flow` (CSS columns) is deprecated: the browser may break
  a box at a column edge and start the next column lower.
- **List and detail**: `SplitView` from 1024; `narrow` = list 440 (`--ds-split-list`, 480 from 2400) + detail (min 480; where that leaves the detail less than half, as on a 1024 iPad beside the sidebar, the list gives way), `wide` =
  `1fr : 1.12fr`. The detail is a box beside the list, the shown entry carries `selected`; below
  1024 the detail is a pushed page.
- **Table**: from three comparable columns a list becomes a `Table` beside the sidebar (row 40,
  head 36, sticky head); a clickable row hovers like a list row (inset surface with the hover
  radius). One presentation per page: a month shown as a table shows its older months as tables
  too, with the same unit.
- **Detail in a split**: `Hero actions` puts the detail's buttons on the right of its head; the
  split detail is a `ds-content` query container, so a `PageLayout variant="detail"` inside it
  gets its columns from the detail's width.
- **Detail page** (round 2): the page's actions sit at the title block (`Hero actions`, standard
  height `--ds-control-lg`; beside the sidebar the title keeps the measure and the actions end on
  the column's content edge, centred on the title's first line; where the head is narrower than
  `--ds-cq-hero`, 584 = title minimum + gap + actions, they go under the title); `PageLayout variant="detail"`
  gives a reading column (`--ds-measure`, filled first, so its head keeps the actions beside the
  title) and a facts column (the rest from 360; from `--ds-cq-detail-2`, 1180, up to
  `--ds-aside-detail-max` 520). `extra` (history, links) stands under the facts, and from `--ds-cq-detail-3` (1400) in a
  third column, so a 27" detail has no empty half; the state as `Status pill`.
- **Form**: `.ds-form-col` 760 from A; save in the page head on a desktop, in the action bar on a
  phone.
- **Sidebar**: 256 (248 at 900–1239), wide enough for every entry with its count in the default
  type; a name never ends in an ellipsis (with large text it wraps between words). Audit
  `ds-sidebar-cut`. Surface v1 (default, owner decision): white (the box tone)
  with a 1 px line in the box line colour (`--ds-sidebar-line`), so it stands clearly off the
  tinted main without a third tone; the chosen entry in the soft brand tone. v2: the page tone,
  the chosen entry white with a hairline. Text 16, icons 20 (`--ds-sidebar-text`,
  `--ds-sidebar-icon`); counts are small pills sized to the number. Logo and main action stay on
  top (`.ds-sidebar__top`), the person's row at the bottom (`.ds-sidebar__foot`,
  `SidebarProfile`), only the sections between them scroll (`.ds-sidebar__scroll`). Every
  destination is an entry (no More button). Sources: SAP Fiori sidebar (the list scrolls between
  a fixed header and footer)
  https://www.sap.com/design-system/fiori-design-ios/v25-8/components/navigation-and-search/sidebar/usage ;
  NN/g sticky headers https://www.nngroup.com/articles/sticky-headers/ .
- **Top bar** (`--brand-nav: top`, Omni): a floating bar 64 high, 16 from the top, on the content
  width (Omni 1376), centred, hairline instead of a shadow; tabs as pills, the chosen one
  `--ds-nav-active-bg`/`-fg`/`-icon` (Omni: ink pill with the amber icon).
- **Head in the box** (`--brand-head: inside`): from 900 the section head becomes the top of its
  box.
- Density comes from the grid and the width, not from small type: text 15–16, secondary text ≥ 14.

Sources: Apple HIG sidebars https://developer.apple.com/design/human-interface-guidelines/sidebars
and split views https://developer.apple.com/design/human-interface-guidelines/split-views ;
sidebar widths https://marioaguzman.github.io/design/sidebarguidelines ; canonical layouts (list
detail, supporting pane) https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts ;
Carbon data table row heights https://carbondesignsystem.com/components/data-table/style ;
lists or tables https://design.procore.com/lists-vs-tables ; line length
https://baymard.com/blog/line-length-readability .

### Patterns

Built from existing blocks, no component of their own:

- **Sheet section, repeatable group**: `SectionHead` (an `IconButton` "remove" as `action` for
  a repeated group) + `FieldRow` + a `ButtonRow` with a `TextAction` "add" under the last group;
  sections in a sheet body keep the section gap, never a box inside the sheet's box.
- **Panel with a head, row with a figure**: `SectionHead count action` + `Group`; `Row value
  meta`.
- **Task or option**: `Row check` is a task (struck through when done); `Row toggle` turns an
  option on or off; `Row swipe` (`start`, `end`) adds swipe actions as in Mail (a finger or the
  mouse; a tap on an action runs it and closes the row; a full swipe past half the row (and past its actions) runs the first
  action, which then fills the row; the row springs back with the finger's speed and keeps its
  actions until it is closed; a `checkButton` slides with the row); `Row liProps` gives the entry's `<li>` a class and `data-*`.
- **Spacing**: the module spaces blocks by sibling margins (`--ds-group-gap`,
  `--ds-section-to-group`); an app wrapper with its own margin or `gap` doubles them.
- **Segment widths**: on a phone a plain segment sizes its options by their words; `small` and
  `inline` options are equally wide.
- **Segment as one control**: a plain segment fills its row on a phone (no wrapper that sizes it
  to its content), stops at `--ds-segment-max` beside the sidebar; hairlines part the options
  that are not chosen and the track has a fine ring; a number goes in `count` (muted, regular weight), not in
  the label. `ds-segment-parts` checks the lines from three options on.
- **Token traps**: `--ds-size-full` is the pill radius (999px), not 100 %; `--ds-leading-N` is
  the line height for type size N; `--ds-stroke-*` are unitless SVG stroke widths;
  `--ds-duration-instant` is 1 ms, a press state also needs `transition: none`.
- **CSS from JS**: `import './x.css'` cannot take `layer()`; wrap the file in `@layer legacy {}`.
- **Context rules**: a new rule scoped to a context (`.ds-content :is(…)`) takes the context in
  `:where()`, so later media rules with plain selectors still win over it.
- **Logo**: a module icon keeps its strokes; `.ds-logo--fill` (or an `<svg>` without `ds-i`)
  fills.
- **Image as row lead**: `IconChip logo={<img …/>} logoFill` (an app's own thumbnail lead goes).
- **Third-party logos** (banks, shops, an app's icon): `LogoTile src fill` as the App Store shows
  app icons: one size per list, the corner 22.5 % of the edge, an app icon to the edge, a site's
  icon on white; only a light picture (judged from its rim) gets a ring of 1.25 px in a cool
  blue-grey at 20 % (`--ds-border-logo`, `--ds-color-line-logo`), drawn over the picture; never
  the hairline, which vanishes on white.
- **Costs and amounts as a change**: `Trend good="down"` (a rise is red, the arrow keeps the
  direction), `text` with the amount as the app writes it, `context` for "ggü. 2025".
- **Long page title beside head buttons**: `LargeTitle` shrinks the title to
  `--ds-largetitle-shrink-min` (0.8) and, below that, gives it its own line under the logo and
  the buttons (`data-shrunk`, `data-stacked`); keep the buttons' words, the title adapts.
- **Many small picture choices** (emojis, colours): `ChoiceCards dense` (48 tiles, the label
  read out only); a grid of small cells built by the app (a month's days, a palette) carries
  `data-ds-grid` (tap floor 32, cells closer than the action gap).
- **Content that scrolls sideways on purpose** (code, tables, formulas): mark the scroller
  `data-ds-scroll-x`; the overlay and inset rules then leave it alone.
- **A sheet over a long list**: keep the page's element stable when the sheet opens (`useMemo`
  for the list, or the sheet's open state in a component of its own); otherwise each open
  re-renders every row. `showModal()` itself costs about 40 ms over 17 000 elements at 4x CPU.
- **Account list** (Finanzguru-like): `Row lead={<LogoLead src=…/>}` for bank or shop logos of
  any shape, the amount and a `Trend` pill at the end (on a phone stacked: amount over trend).
  Green and red come from `--brand-positive`/`--brand-negative`; text uses the dark variants.
- **Logo tile**: flat, `--brand-logo-field` and `--brand-logo-ink`; the app icon system's line
  glyphs go in as they are.
- **Settings choices**: `ProfileProvider language="de"` for an app in one language (no language
  row); without `themes` there is no appearance row. Both rows show by default.

## App look over component tokens

An app keeps its own feel through component tokens in its brand file, never raw values and never
own CSS for module classes:

```css
/* Omni: 40 px icon tiles with the big radius, dark glyphs on the amber core */
:root {
  --brand-core: #e9a114;
  --brand-on-core: #1e1915;
  --brand-text: #986100;
  --brand-indicator: #bf8200;
  --ds-ichip-size: var(--ds-ichip-size-md);
  --ds-ichip-radius: var(--ds-radius-max);
}
```

Every `--ds-<component>-*` in the component level of `design-tokens.css` may be overridden this way
(group surface and radius, section colour and size, figure colour, large-title size, tab bar and
tab colours, chip, tile, segment and button looks, the docked bar's tokens). The kit shows the
result; the design audit judges it. Often asked:

| Want | Tokens |
|---|---|
| count pills at icons in the brand colour (a light core: Omni's amber with dark digits) | `--ds-badge-bg: var(--ds-color-accent); --ds-badge-ink: var(--ds-color-text-on-accent)` |
| sidebar or top-bar entries bolder | `--ds-sidebar-weight`, `--ds-sidebar-weight-active` (default 500 / 600) |
| row title and meta weights | `--ds-row-title-weight`, `-title-weight-unread`, `-subtitle-weight`, `-meta-weight` |
| section heads in the app colour | `--ds-section-color: var(--ds-color-text-accent)` |
| a chart series away from the brand colour | `--brand-data-N`, `--brand-data-N-text` (brand keys) |
| a floating sheet card on a phone instead of the docked sheet | `--ds-sheet-inset` 16, `--ds-sheet-gap` `max(env(safe-area-inset-bottom), 16px)` as tokens, `--ds-sheet-radius-bottom` (default 0, docked) |

The navigation breakpoint (sidebar or top bar from 900, tab bar below) is the same for every
brand: media queries cannot read a variable, and one breakpoint keeps the device matrix whole.
An app's own breakpoints that mean "the shell has a sidebar" (`@media`, `matchMedia`, a 1024 of
old) move to 900 or read `useBreakpoint()`; otherwise titles or actions go missing between 900 and
the old value.

## What stays in the app

The module draws the line here; the app keeps:

- content, copy (all labels are props), information architecture, routes and data,
- the brand file (`src/brand.css`) and component-token overrides,
- app-specific visuals that are artwork, not UI (charts beyond `Spark`, maps, a camera layer, a
  printed page): marked with `design-allow-file: <reason>`,
- its own React structure: the building blocks are components, not a framework.

Own visuals built as markup strings (an SVG through `innerHTML`) carry classes, not `style="…"`
attributes: the apps' CSP (`style-src 'self'`) drops inline style attributes in markup.

## Migrating an app

1. `install -modules design` (or `sync` with `design` added to the app's module list): the
   modules it requires (`sheet`, `toast`, `motion`, `touch`, `scroll-edges`, `pwa-shell`,
   `phone-audit`) come with it, and `check` with the same list covers them. Add the CSS imports in
   the order above; add `src/brand.css` (start from the lab's block for the brand,
   `examples/design-lab/src/brand.css`, and its fonts in `src/fonts.css`). The module files compile
   under `strict` and `noUncheckedIndexedAccess`.
   Write the presets the brand file sets (`data-ds-shape`, `data-ds-head`, `data-ds-nav` …) also on
   `<html>` in `index.html`: `applyPresets()` runs only once the `Sidebar` mounts, the attribute in
   the HTML gives the first paint the right look and wins over the brand key.
2. Replace the app's shell (top bar, tabs, more menu, sidebar) with `DesignShell` components in
   the `AppShell` slots. Pages that draw their own title use `PageHead` (Components, "Page head from the
   page"). Old global CSS goes into a layer `legacy` below `foundation` (MIGRATING v1.23.0 has the
   statement; a `@layer legacy;` after `shell.css` would land on top).
3. Replace lists, fields, sheets and states screen by screen with the building blocks; delete the
   app's own CSS for them. Desktop pages with `PageLayout`, `SplitView`, `Table` and
   `.ds-form-col` (above).
4. Move the app's CSS onto tokens: `node scripts/design-codemod.mjs src/**/*.css` shows each change
   (nearest step: spacing, type, radius roles, sizes, weights, z, line heights, tracking,
   durations, easings), `--write` applies them; colours, shadows and widths far from a step stay
   for a person. Read the dry run against the old values where a size feeds a `calc()` or a
   `flex-basis` (a 30 that became 31 can wrap a row). Then `node scripts/design-check.mjs` in CI; fix or mark (`design-allow: <reason>`)
   what remains.
5. Add `designAudit()` to the app's phone audit (`e2e/phone.spec.ts`) and a `/_kit` route.
6. Set `build.cssTarget` (above) and wrap `brand.css` in `@layer design.brand`.
7. Dark mode: the steps under "Light, dark and text size" (default on `<html data-theme>`, the
   theme-color meta with `data-from`, `profile-theme.js`), then pass `themes` to `ProfileProvider`
   once the app's own remaining visuals work in dark.

## Checks

**design-check** (`node scripts/design-check.mjs [--root app] [--dir src] [--allow glob]`) fails
on raw look values in app code. `--root` names the app (its `package.json` `designCheck.allow`,
the allow globs); `--dir` (repeatable, default `src`) is scanned under it, and the globs also
match relative to the parent of each `--dir`, so `--dir web/src` from a repository root skips
`web/src/foundation/**` and `web/src/brand.css`. It reports in CSS: colours (also as a `var()`
fallback), lengths for spacing, sizes and widths, borders, outlines, transforms, radii and type,
weights (`bold` and numbers), line heights, shadows with a raw length or colour, durations, easing
curves, z-index, `backdrop-filter` and gradients, and a `:has()` whose subject is `html`, `:root`, `body`
or `.app-shell*` (the shell takes attributes instead: a `:has()` there makes every change below
it, a badge or a row, restyle the whole document); in TS/TSX: hex and rgb strings, inline style
values in `style={{ … }}` and `el.style.x =` (lengths, z-index, named colours, shadows,
transitions, weights), `backdropFilter`, gradients and Tailwind arbitrary, palette and look-scale
classes. Media and container query widths, shadows built from tokens and geometry outside a style
object pass. Allowed: `src/foundation/**`, `src/brand.css`, `src/brand/**`, tests; exceptions with
a reason (`design-allow:` on the line or the one before, `design-allow-file:` in the first five
lines, `--allow` globs or `package.json` `designCheck.allow`). It also reports `undefined token`:
a `var(--ds-*)` without a fallback that no scanned file defines (the module's `src/foundation`
included), such as `var(--ds-size-160)` where the scale has no 160; the browser drops the whole
declaration without a word. The rule is off when no token file is among the scanned files. The rules are tested in
`frontendregistry/testdata/design_check_test.mjs`.

The usage rules of `eslint-design.mjs` that need no ESLint run in it too, with the same ids: raw
`<input>`, `<select>`, `<textarea>`, `<button>`, `<dialog>`, `<table>`, `type="number"`,
`<Field type="date">`, `alert()`/`confirm()`/`prompt()`, an unknown icon name, two main actions side
by side, `position: fixed`. They warn and leave the exit code alone, so an app does not turn red by
syncing the module; `--strict` or `package.json` `"designCheck": { "strict": true }` makes them fail.

**Baseline.** `--write-baseline` freezes today's findings in `design-baseline.json` (`--baseline
<file>`: another place). With `--baseline <file>` or `package.json` `"designCheck": { "baseline":
"design-baseline.json" }` only findings beyond it fail, usage rules included. An entry is file, rule,
text and count, no line number, so moved lines change nothing and a renamed file keeps its entries.
Fixed findings are listed; `--write-baseline` again takes them out and takes in no new one of a rule
the file knows. A rule that comes with a later module version warns until then. A missing or broken
baseline ends with exit 2.

Inside `min()`, `max()` and `clamp()` a zero keeps its unit (`0px` or `var(--ds-space-0)`): a bare
`0` there makes the whole declaration invalid (a codemod that turns `min(0px, …)` into `min(0, …)`
loses the 44 px hit areas). Plain `0` elsewhere passes design-check.

**design-audit** (`designAudit()` for `auditPage` of the phone audit) adds `ds-small-text` (14 px
floor except the module's small places: tab labels, badges, media badges, stacked segment labels, sidebar counts, the calendar sheet's
month), `ds-text-inset` (8 px; not inside the calendar sheet and page preview leads), `ds-overlap`
(visible text of two elements), `ds-contrast` (WCAG AA against the opaque background) and
`ds-page-margin` (20 px on phones; chips and tabs start on the content's text edge, which moves
with the centred iPad column), and judges the module's controls like buttons. Floating layers covering content and
everything outside an open modal are left out. Further rules: `ds-head-overlap`,
`ds-sheet-foot`, `ds-sheet-overflow`, `ds-field-overflow`, `ds-lead-air`, `ds-action-gap`,
`ds-sidebar-cut`, `ds-tab-shift`, `ds-hover-radius`, `ds-head-actions`,
`ds-section-proximity`, `ds-overlay` (a shell part over an open overlay), `ds-overlay-scroll`
(an overlay that scrolls sideways, or with a scrollbar although its content fits the window),
`ds-double-scroll` (two scrollbars on one box), `ds-segment-cut` (a segment option cut or
outside its track), `ds-segment-parts` (three or more options without a line between two that are not chosen), `ds-text-on-image` (text over its row's own picture), `ds-label-break` (a word in a label broken across lines), `ds-glued-text`
(two texts touching without a space), `ds-desktop-block` (see Desktop layout), `ds-table-reach` (a table wider than its box: the last column reachable by scrolling, an end fade, no hidden scrollbar) and `ds-no-glass`. The phone audit itself checks `cls` on every route: the layout shifts of the page's build (no input before them) add up to at most `clsBudget` (0.05); `perfAudit` reports `cls` against the same budget.
`ds-page-margin` also reports settings groups and boxes outside `.ds-content` that touch the
window side on a phone; `ds-desktop-block` reports `.ds-settings` outside `.ds-content` and a
footer-slot child (composer, banner) off the centred block. An `ignore` a route adds reaches the
shared rules too (`PlatformRule.run(page, { ignore })`).

**Performance audit in CI**: `perf.spec.ts` is not a gate of the image build: on a shared builder
the times are noise. Run it with `PERF=1` on a quiet machine before a release.

**Settings and the profile**: every app has a settings page (`/settings`) in the iOS layout:
`SettingsPage` with `SettingsGroup`s (Person, General, the app's groups, Connections, pages
below, Account) of `SettingRow`s (`switch`, `segment` for two or three short values, `choice`
for more, a list sheet; `link` with a value and a chevron, `external` for a new tab). The
`profile` module fills the person and general groups (`ProfileSettings`). The profile card sits
at the bottom of the sidebar and, compact, in the phone's head; it opens a slim menu (the
person, at most two quick switches, Settings, the account and "Abmelden" from `logoutHref`), 360
wide beside the card, a sheet on a phone; a direct link to the settings page only with `logoutHref={false}` and nothing else.

**Kit**: `<DesignKit logo={…} />` on a `/_kit` route shows every block, the app's palette, its
contrast table and the box-over-page step (ΔL*), in light and dark.

## Acceptance

An app on this module is accepted when it meets the criteria below on every size: phones
375x667 and 390x844, iPad 820x1180 and 1180x820, desktops 1440x900, 1920x1080 and 2560x1440
(`ACCEPTANCE_VIEWPORTS`), in Chromium and WebKit, light and (where the app has it) dark, with
demo data. Each criterion names its check: an audit rule (phone audit with `designAudit()`), an
e2e building block, a budget (`perfAudit`) or, where no machine can judge it, a review question
with the measurement the reviewer takes on a screenshot. An app's own exception to a rule
(`ignore`, `skip`) needs a reason in its spec.

Behaviour and speed

1. Tab, segment and view switches are instant; no page transition, nothing shows through (head
   and nav cover in every frame). Check: `ds-overlay`; lab `transitions.spec.ts` samples
   `elementFromPoint` at 30, 70 and 110 ms; `perfAudit` first paint.
2. At 4x CPU a tab or segment paints its content within 100 ms, no long task over 50 ms, at most
   one style recalculation over half the DOM, at most 3000 DOM elements. Check: `perfAudit`
   budget (fails the build); lab benchmark `?route=list&bench=1000`.
3. No scroll jump: marking, filtering, switching views and row actions keep the position
   (±2 px); Back restores it (±4 px). Check: `pwa-shell` scroll memory, lab `perf.spec.ts`;
   review: `scrollTop` of `.app-shell-main` before and after each row action, ±2.
4. Every button and link does something (an address, a dialog, a DOM change, a request). Review:
   click every control of each main page once; count the ones without an effect (0).
5. Menus, popovers and sheets: a second click on the trigger closes, as do Escape and a click
   outside; nothing flickers. Check: the module's `Sheet`, `ContextMenu`, `ProfileMenu`
   (lab tests); review for an app's own layer: the three ways, each closes in one action.
6. Sheets and overlays are opaque, above every shell part, the page behind inert, no sideways
   scroll, no rubber band without content to move. Check: `ds-no-glass`, `ds-overlay`,
   `ds-overlay-scroll`, `ds-sheet-overflow`, `sideways-pan`.
7. Motion only where it carries meaning (the sliding tab mark, a sheet), short; no entrance on
   every page load. Check: `running-animation` under reduced motion; `useEntrance` with
   `once: 'session'`; review: animations on a second visit of the same page (0).
8. No console warning or error; errors appear as a sentence in the app's language, never as
   browser or schema text. Check: the phone audit's error gate (`page-error`,
   `console-error`, `request-failed`); review: the error states' wording.

Spacing and alignment

9. Nearness: a section head sits close to its own box (about 8), far from the box above (24 to
   32). Check: `ds-section-proximity`.
10. Hover and selection surfaces keep one visible inset to the box edge; a lead keeps the same
    air left, top and bottom (±2); nothing moves when selected. Check: `ds-hover-radius`,
    `ds-lead-air`, `ds-tab-shift`.
11. One right content edge per panel: title actions, tables and boxes end there; only running
    text may end earlier. Check: `ds-head-actions` (±2).
12. Title actions centred on the title's first line, a section action on the head's line.
    Check: `ds-head-actions`, lab "section heads are equally high".
13. Actions side by side: at least 16 from text to text, surfaces never touch, the first action
    flush with the text edge. Check: `ds-action-gap`.
14. At most two left edges in a row; pills and chips in a row align. Check: `ds-page-margin`
    (chips and tabs on the text edge); review: count the left edges per row (≤ 2).
15. Columns of a multi-column page start level, first heads on one line, no unexplained
    dividers. Main and side column form one block on wide screens: centred beside the sidebar
    (±8), column gap ≤ 48, nothing past the window. Check: `ds-desktop-block` at 1920 and 2560;
    review: the first heads' top edges (±2).
16. No box with scrollbars both ways; content that fits does not scroll. Check:
    `ds-double-scroll`, `ds-overlay-scroll`.
17. A region that runs over sideways (a table, a matrix) shows it (an edge fade) and a mouse can
    reach it (a scrollbar); wide content uses the full width, column heads without ellipsis.
    Check: `Table` with `useTableReach` (`data-wide`), `.ds-page--wide`; review: column heads
    whole at 1440.
18. Forms: every field equally high (text, number, date, select), label above, help below and
    left-aligned, no field wider than its container. Check: `ds-field-overflow`, lab "one
    control height on a page"; review: field heights on the app's forms (equal ±1).
19. Titles never overlap head buttons or pills, no title twice, no hyphenation in titles, no
    word broken in a label (sidebar, menus, segments). Check: `ds-head-overlap`,
    `ds-label-break`, `ds-sidebar-cut`, `ds-segment-cut`, `ds-glued-text`.

Colour and hierarchy

20. Data colours by meaning: income green, spending warm, neutral blue or grey; never by slot
    number. Check: the tokens `--ds-color-data-positive|negative|neutral|muted` and the kit's
    contrast table (≥ 3:1); review: charts read from the meaning tokens.
21. One filled main action per region, secondary actions as text buttons; equals look equal;
    buttons are never full width on a tablet or desktop. Check: lab "one button kind per
    level"; review: filled buttons per region (≤ 1).
22. At most two surface tones per screen; boxes white with a hairline; selection as a faint
    brand tint without a ring; contrast AA. Check: `ds-contrast`; review: surface tones (≤ 2).
23. Light, no dark sections; no glass capsule look. Check: `ds-no-glass`; review.

Consistency between apps

24. One shell, one page head, the same sheets, rows and switches from the module; an app's own
    head or banner only with a reason. Check: `design-check` (no raw look values); review: own
    chrome components (0 without a reason).
25. The profile menu is slim and the same everywhere; settings live in one place (`/settings`).
    Check: `profile` module; phone-audit route with `openProfileMenu` and `/settings` on every
    size.
26. The sidebar is wide enough for every entry without an ellipsis. Check: `ds-sidebar-cut`.
27. A demo mode instead of disguise; only demo data in public. Review.

Content

28. List rows show a display name, not raw text; line 2 as grey text; a currency only when it
    differs; the same leads; nothing important cut (wrap first, then shorten). Check:
    `text-overflow`, `number-split`, `Row subtitleWrap`; review: rows at 320 with large text.
29. Texts are concrete, without slogans, in the app's language with its number format. Review.

## The design lab and the device matrix

`examples/design-lab/` is a real app built from `template` and the registry modules (`design`,
`profile`, `pwa`; template files are its own, as in any app). Routes, all in four brands (Paper,
Finance, Omni with warm neutrals, top bar and heads in the box, Acme with its own fonts),
light, dark and system, both tab bars and text size +2, switchable in the More sheet and in the
URL (`?brand=omni&route=list&theme=dark&bar=docked&text=large`):

| Route | Situation |
|---|---|
| `home` | overview: figures, AI place, two columns of boxes, a side column from 1024 (Omni: day column on the left) |
| `list` | Paper: list beside the document (narrow split); Finance: table beside the sidebar; Omni: mail beside the reader (wide split); sticky search, chips, month heads, swipe, 30-row tail |
| `detail` | top bar with back and the actions (desktop: in the bar), hero, main column and facts beside it, action bar on a phone |
| `form` | text, number with unit, mail with validation, choice sheet, slider, segment, check and switch rows; 760 column, save in the head (desktop) or the footer (phone) |
| `sheets` | small and tall sheet (field inside), single and multiple choice, toasts with undo and error, menu, info |
| `states` | empty, error, loading skeletons, AI busy/done, status marks |
| `kit` | `DesignKit` |

```bash
cd examples/design-lab
pnpm install --frozen-lockfile
pnpm check              # registry check, typecheck, design-check, build
pnpm dev                # local
pnpm test:matrix        # the device matrix in shards (ci/matrix.sh; LAB_PORT, LAB_WORKERS, MATRIX_*)
pnpm build              # static build with a relative base: dist/ runs from any path
```

The matrix (`playwright.config.ts`): WebKit iPhone 402×874, 375×667, 320×568; iPad 820×1180,
1180×820, 1024×1366; Chromium 1440, 1920 and 2560; Firefox 1440. `e2e/perf.spec.ts` holds the 1000-row benchmark and the scroll memory on Back. Every brand, route and theme passes the
phone audit with the design rules (overlap, 44 px targets on touch, 8 px text inset, page margin,
sideways overflow, AA contrast in light and dark, console errors, axe on one phone and one
desktop), plus: the other tab bar for every brand, text +2, the system theme, reduced motion,
sheets (button, Escape, drag on touch, focus back), toasts above nav and footer, the soft keyboard
(pwa-shell keeps the nav on focus, hides it for a keyboard, keeps the field in view), keyboard
navigation, back and browser back, the collapsing title and the docked bar's geometry.
`e2e/layout.spec.ts` holds one test per visible layout rule: right edges and button kinds, lead
and text edges, inset hover, control heights, section heads, ΔL* per brand and mode, the dark kit
preview in the build, layers against a preflight, the docked bar at 320 and text +2, edge A and
the 1360 width, sidebar entries and counts, side column, columns, top bar and heads in the box,
split variants, table, form column, the upright iPad, 320.
`TestDesignLab` (`go test ./frontendregistry`) fails when a module changes without
`pnpm registry-sync` in the lab and runs the matrix with `DESIGN_LAB_MATRIX=1`.
