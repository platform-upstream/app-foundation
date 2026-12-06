# Design language (registry module `design`)

The shared look of the first-party apps: direction "F Kombi" at colour level "ausgewogen"
(balanced). It is the one look-bearing registry module (handbook decision 0006); every other
module stays look-neutral (handbook 0005). An app installs it like any module and keeps only its
brand inputs, its content and the few things that are truly its own.

```bash
go tool frontend-registry install -target . -modules design
go tool frontend-registry check   -target . -modules design
```

`design` requires `pwa-shell`, `sheet`, `toast`, `motion`, `touch`, `scroll-edges` and
`phone-audit`; the installer adds them. Files in the app:

| File | What |
|---|---|
| `src/foundation/design-tokens.css` | every look value as a variable, four levels, light and dark |
| `src/foundation/design.css` | the components in `@layer design.components`, plain classes |
| `src/foundation/Design.tsx` | React building blocks over those classes |
| `src/foundation/DesignShell.tsx` | top bar, large title, tab bar, more sheet, sidebar |
| `src/foundation/DesignKit.tsx` | the kit page (every block, the app's palette, its contrast) |
| `src/foundation/design-core.ts` | logic without React: brand API, contrast, amounts, swipe, placement |
| `src/foundation/design-icons.ts` | the outline icon set |
| `scripts/design-check.mjs` | the app CI check against raw look values |
| `e2e/foundation/design-audit.ts` | design rules for the phone audit |

Import order in `main.tsx`: `shell.css`, `touch.css`, `motion.css`, `sheet.css`, `toast.css`,
`scroll-edges.css`, `design-tokens.css`, `design.css`, then the app's `brand.css` and its own CSS.
Layers: `foundation` < `design.tokens` < `design.components`; the app's CSS stays unlayered and
wins.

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
| `--brand-soft`, `--brand-surface`, `--brand-page`, `--brand-negative` | derived / neutral | optional |
| `--brand-*-dark` | derived | `core`, `on-core`, `text`, `indicator`, `soft`, `negative`, `surface`, `page` for dark mode |
| `--brand-font`, `--brand-font-display`, `--brand-font-numeric`, `--brand-font-adjust` | system stack | text, titles and hero figures, amounts (always tabular), `font-size-adjust` |
| `--brand-logo-radius` | `min(22%, 10px)` | |
| `--brand-tabbar-style` | `capsule` | `capsule` or `docked` (tab bar below) |

The kit (`/_kit` route with `<DesignKit />`) shows the palette and runs `checkPalette` on it.

### Platform override at run time

A platform may set the brand for every app it hosts without a rebuild: it serves
`/brand.json` (`{"--brand-core": "#0f7b6c", "--brand-font": "…"}`) and the app calls
`loadBrand()` from `design-core.ts` before the first render. `sanitizeBrand` passes only the
keys above with harmless values (a colour, a font list, a length, a `color-mix` of those, one of
the plain words such as `docked`; no `;`, braces, `url()`, `@import` or escapes; 240 characters
at most); `applyBrand` sets them on `<html>`. The platform's values beat the app's brand file
because inline style wins. Fonts named there must exist on the device or be served by the
platform; the module ships none.

### Palette choice

Each app keeps its own colour (Paper red-orange, Finance blue, Omni amber …) at the balanced
level: accent on the large title, section heads, active tab, primary actions and marks; neutral
surfaces elsewhere. Section heads are in the accent colour (`--ds-section-color`) because the
balanced level gives each app a recognisable rhythm; an app that wants them neutral sets
`--ds-section-color: var(--ds-color-text)`. Kids' games are excluded: they keep their own playful
look and use only the look-neutral modules.

## Light, dark and text size

Every semantic colour is `light-dark(light, dark)`. The mode follows `color-scheme`:

- light by default (an app without `data-theme` stays light: dark mode is opt-in per app),
- `data-theme="dark"` on `<html>` or any element (a dark preview inside a light page),
- `data-theme="system"` follows the system.

The `profile` module's `profile-theme.js` sets `data-theme` before the first paint from the
person's stored choice (`profile.theme`: `auto|light|dark`); an app with a dark look loads it in
`<head>`.

Text size: `:root[data-text-size='large']` raises `--ds-text-scale` to `--ds-ratio-text-large`
(1.1875, i.e. 16 → 19, roughly two steps of iOS Dynamic Type). Type and line heights grow,
spacing and targets stay. The design audit runs with it (lab: `text=large`).

## Components

Every class works without React; the React components render exactly that markup.

| Area | React | Classes |
|---|---|---|
| Shell | `TopBar`, `LargeTitle`, `useLargeTitle`, `Logo`, `HeadButton`, `TabBar`, `MoreSheet`, `Sidebar` | `.ds-topbar`, `.ds-largetitle`, `.ds-dock` + `.ds-tabbar` + `.ds-tab`, `.ds-sidebar` |
| Lists | `Group`, `Row` (swipe, actions, after, more), `SectionHead` (count, info, action, total, fold), `MonthHead`, `DayHead`, `KeyValue` | `.ds-group`, `.ds-row`, `.ds-section`, `.ds-monthhead`, `.ds-dayhead`, `.ds-kv` |
| Figures | `Amount`, `StatBand`, `Spark`, `Progress`, `Hero` | `.ds-amount`, `.ds-stats`, `.ds-spark`, `.ds-progress`, `.ds-hero` |
| Marks | `IconChip`, `Initials`, `Avatar`, `Badge`, `Status`, `Stamp`, `Icon` | `.ds-ichip`, `.ds-initials`, `.ds-avatar`, `.ds-badge`, `.ds-status`, `.ds-stamp` |
| Input | `Button`, `ButtonLink`, `TextAction`, `Field`, `TextArea`, `SelectField`, `Slider`, `Segment`, `Search`, `ChipRow` + `Chip`, `Tabs` | `.ds-btn`, `.ds-field`, `.ds-segment`, `.ds-search`, `.ds-chips`, `.ds-tabs` |
| Overlays | `Sheet`, `ListSheet`, `ContextMenu`, `InfoTip`, `Toasts`, `ActionBar` | `.ds-sheet`, `.ds-menu`, `.ds-popover`, `.ds-toasts`, `.ds-actionbar` |
| AI and states | `KiPlace`, `SuggestCard`, `EmptyState`, `Skeleton`, `SkeletonGroup`, `Prose` | `.ds-ki`, `.ds-suggest`, `.ds-empty`, `.ds-skel` |

Rules the components keep:

- The nav is the last flex child of the shell and never `position: fixed`; `--shell-nav-height`
  and `--shell-footer-height` (pwa-shell) place toasts above nav and footer.
- Glass (`backdrop-filter`) only on the floating layer: tab capsule, collapsed header band, sheet.
- Every movement under `prefers-reduced-motion: no-preference`.
- Icon chips are filled (outline only for "planned"); icon chip 28 px, tab label 12 px.
- Amounts: Swiss grouping with `’`, real minus, tabular figures; a three-letter currency code
  stands before the number (`CHF 84.60`), a symbol after it (`84.60 €`); `unitFirst` overrides.
- Targets 44 px on touch; text at least 8 px from the side of its box; page margin 20 px on phones.

### Tab bar: capsule or docked

Two variants of the same `TabBar`, chosen by a token so a platform or an app sets it without code:

- `capsule` (default): the floating glass capsule of direction F, a lens slides under the active
  tab, the content scrolls under it.
- `docked`: opaque bar over the full width at the bottom (surface colour, no glass), a hairline on
  top, 56 px plus the home indicator; icons 28 px and outlined, the active tab marked by a 3 px bar
  at the top edge over its icon (`--ds-tab-docked-mark`, ink by default; an app may use
  `var(--ds-color-indicator)`), labels 12/600, inactive muted; each tab is a full-height target;
  the scroller ends above it (no overlap). A count can sit inside the icon (`iconCount`, a cart's
  "0") instead of a badge.

Choose with `--brand-tabbar-style: docked` (platform, `/brand.json`), `--ds-tabbar-style: docked`
on `:root` (app brand file) or `<TabBar variant="docked">` (code). `TabBar` writes the result as
`data-style` on `.ds-dock` and follows token changes on `<html>` at run time; without React set
`data-style="docked"` yourself. Both variants keep the pwa-shell rules and run in the device
matrix.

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
result; the design audit judges it.

## What stays in the app

The module draws the line here; the app keeps:

- content, copy (all labels are props), information architecture, routes and data,
- the brand file (`src/brand.css`) and component-token overrides,
- app-specific visuals that are artwork, not UI (charts beyond `Spark`, maps, a camera layer, a
  printed page): marked with `design-allow-file: <reason>`,
- its own React structure: the building blocks are components, not a framework.

## Migrating an app

1. `install -modules design`; add the CSS imports in the order above; add `src/brand.css`.
2. Replace the app's shell (top bar, tabs, more menu, sidebar) with `DesignShell` components in
   the `AppShell` slots.
3. Replace lists, fields, sheets and states screen by screen with the building blocks; delete the
   app's own CSS for them.
4. Run `node scripts/design-check.mjs` in CI; fix or mark (`design-allow: <reason>`) what remains.
5. Add `designAudit()` to the app's phone audit (`e2e/phone.spec.ts`) and a `/_kit` route.
6. Dark mode: load `profile-theme.js` and pass `themes` to `ProfileProvider` once the app's own
   remaining visuals work in dark.

## Checks

**design-check** (`node scripts/design-check.mjs [--dir src] [--allow glob]`) fails on raw look
values in app code: colours (hex, functions, named colours), lengths for spacing, radii and type,
font weights, line heights, shadows, durations, z-index, `backdrop-filter`, gradients; in TS/TSX
hex/rgb strings, inline style lengths, `backdropFilter` and Tailwind arbitrary or palette values.
Allowed: `src/foundation/**`, `src/brand.css`, `src/brand/**`, tests; exceptions with a reason
(`design-allow:` on the line or the one before, `design-allow-file:` in the first five lines,
`--allow` globs or `package.json` `designCheck.allow`).

**design-audit** (`designAudit()` for `auditPage` of the phone audit) adds `ds-small-text` (14 px
floor except the module's 12 px places), `ds-text-inset` (8 px), `ds-overlap` (visible text of
two elements), `ds-contrast` (WCAG AA against the opaque background) and `ds-page-margin` (20 px
on phones), and judges the module's controls like buttons. Floating layers covering content and
everything outside an open modal are left out.

**Kit**: `<DesignKit logo={…} />` on a `/_kit` route shows every block, the app's palette and its
contrast table, in light and dark.

## The design lab and the device matrix

`examples/design-lab/` is a real app built from `template` and the registry modules (`design`,
`profile`, `pwa`; template files are its own, as in any app). Routes, all in four brands (Paper,
Finance, Omni with component-token overrides, Acme with its own fonts and the docked tab bar),
light, dark and system, both tab bars and text size +2, switchable in the More sheet and in the
URL (`?brand=omni&route=list&theme=dark&bar=docked&text=large`):

| Route | Situation |
|---|---|
| `home` | large title, figures, AI place working or done, sections, swipe rows |
| `list` | long list with sticky search, filter chips, month and day heads, swipe, 30-row tail |
| `detail` | top bar with back, hero, key-value, action bar in the footer |
| `form` | text, number with unit, mail with validation, choice sheet, slider, segment, notes; save in the footer (soft keyboard) |
| `sheets` | small and tall sheet (field inside), single and multiple choice, toasts with undo and error, menu, info |
| `states` | empty, error, loading skeletons, AI busy/done, status marks |
| `kit` | `DesignKit` |

```bash
cd examples/design-lab
pnpm install --frozen-lockfile
pnpm check              # registry check, typecheck, design-check, build
pnpm dev                # local
pnpm test:matrix        # Playwright over the device matrix (LAB_PORT, LAB_WORKERS)
pnpm build              # static build with a relative base: dist/ runs from any path
```

The matrix (`playwright.config.ts`): WebKit iPhone 402×874, 375×667, 320×568; iPad 820×1180,
1180×820, 1024×1366; Chromium 1440 and 1920; Firefox 1440. Every brand, route and theme passes the
phone audit with the design rules (overlap, 44 px targets on touch, 8 px text inset, page margin,
sideways overflow, AA contrast in light and dark, console errors, axe on one phone and one
desktop), plus: the other tab bar for every brand, text +2, the system theme, reduced motion,
sheets (button, Escape, drag on touch, focus back), toasts above nav and footer, the soft keyboard
(pwa-shell keeps the nav on focus, hides it for a keyboard, keeps the field in view), keyboard
navigation, back and browser back, the collapsing title and the docked bar's geometry.
`TestDesignLab` (`go test ./frontendregistry`) fails when a module changes without
`pnpm registry-sync` in the lab and runs the matrix with `DESIGN_LAB_MATRIX=1`.
