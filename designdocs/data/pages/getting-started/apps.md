# Apps

> Install the design module into an app, wire its CSS, brand file and index.html, build a first page and keep it checked in CI.

Source: https://platform-upstream.github.io/app-foundation/getting-started/apps/

The design system is the registry module `design`. It is source, not a package: the registry
copies reviewable files into the app, and `check` keeps them identical to the release the app
pins in its `go.mod`. The app keeps its brand file, its content and the few visuals that are
truly its own.

## Install

```bash
go tool frontend-registry install -target . -modules design
go tool frontend-registry check   -target . -modules design
```

`design` requires `pwa-shell`, `sheet`, `toast`, `motion`, `touch`, `scroll-edges` and
`phone-audit`; the installer adds them. After a pin bump, `sync` with the app's module list
replaces the registry-owned files (`scripts/foundation-sync.sh`); review its diff. `check` fails
on any changed registry file, so the image build catches an edit in `src/foundation`.

| File in the app | What |
|---|---|
| `src/foundation/design-tokens.css` | every look value as a variable, four levels, light and dark |
| `src/foundation/design.css` | the components in `@layer design.components`, plain classes |
| `src/foundation/Design.tsx` | React building blocks over those classes |
| `src/foundation/DesignShell.tsx` | top bar, large title, tab bar, more sheet, sidebar |
| `src/foundation/DesignKit.tsx` | the kit page: every block, the app's palette and its contrast |
| `src/foundation/design-core.ts` | logic without React: brand API, contrast, amounts, swipe, placement |
| `src/foundation/design-icons.ts` | the outline icon set |
| `scripts/design-check.mjs` | the CI check against raw look values |
| `scripts/design-codemod.mjs` | moves raw values in the app's CSS onto the nearest token step |
| `e2e/foundation/design-audit.ts` | design rules for the phone audit |

The files land in three folders (`src/foundation`, `scripts`, `e2e/foundation`): an image build
that runs `frontend-registry check` needs all three in its context. The module compiles under
`strict` and `noUncheckedIndexedAccess`.

## CSS import order

In `main.tsx`, in this order:

```ts
import './foundation/shell.css';
import './foundation/touch.css';
import './foundation/motion.css';
import './foundation/sheet.css';
import './foundation/toast.css';
import './foundation/scroll-edges.css';
import './foundation/design-tokens.css';
import './foundation/design.css';
import './brand.css';
import './app.css'; // the app's own few classes
```

The layer order is declared at the top of `shell.css` and `design-tokens.css`:

```css
@layer theme, base, foundation, design.tokens, design.brand, design.a11y, design.components;
```

`theme` and `base` are Tailwind's, so a preflight loses against every component. The app's own
CSS stays unlayered and wins. An app that imports something before `shell.css` puts this
statement at the top of that file: a build that merges layer statements keeps the first one.

## Build target

The colours use `light-dark()`. Vite's default CSS target lowers it to a fallback that ignores
`data-theme` on an element, so a dark preview inside a light page stays light. Every app sets:

```ts
// vite.config.ts
build: { cssTarget: ['safari17.5', 'chrome123', 'firefox128'] }
```

## Brand file

`src/brand.css` is the only app file allowed raw colours and font names. Wrap it in the layer
`design.brand`:

```css
@layer design.brand {
  :root {
    /* logo, active tab, primary button, chips */
    --brand-core: #1f6feb;
    --brand-partner: #9aa6ff;
    /* the core as text: 4.5:1 on page, box and soft */
    --brand-text: #1557c9;
    --brand-soft: #e3edfd;
  }
}
```

Start from one of the lab's blocks (`examples/design-lab/src/brand.css`); Foundations, Brands
lists every key and preset.

## index.html

```html
<html lang="de" data-theme="light" data-ds-shape="medium">
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#f6f7f9" data-light="#f6f7f9" data-dark="#0d0e11" data-from="body" />
    <script src="./profile-theme.js" data-query-key="theme"></script>
    …
```

- `data-theme` is the app's default (`light`, `dark` or `system`); the person's choice in the
  profile overrides it. An app without it stays light.
- The theme-color meta paints the status bar from `data-light`/`data-dark` on the first frame
  and then follows the body's page colour.
- `profile-theme.js` goes in `<head>` before any stylesheet; it sets `data-theme`, the person's
  shape and shadow choice before the first paint. `data-query-key` lets a test open `?theme=dark`.
- `viewport-fit=cover` is required, otherwise the safe-area insets are 0 on iOS and the tab bar
  sits under the home indicator.
- Presets the brand file sets (`data-ds-shape`, `data-ds-head`, `data-ds-nav` …) also go on
  `<html>`: the attribute gives the first paint the right look.

## A first page

The shell parts sit in the `AppShell` slots; pages are built from the components.

```tsx
import { AppShell } from './foundation/AppShell.js';
import { TabBar, PageProvider, PageTopBar, PageHead } from './foundation/DesignShell.js';
import { Group, Row, SectionHead, Amount, PageLayout } from './foundation/Design.js';

export function App() {
  return (
    <PageProvider>
      {({ footer }) => (
        <AppShell
          topBar={<PageTopBar />}
          footer={footer}
          nav={<TabBar label="Navigation" current="home" items={[
            { id: 'home', label: 'Übersicht', icon: 'house', href: '/' },
            { id: 'belege', label: 'Belege', icon: 'receipt', href: '/belege' },
          ]} />}
        >
          <PageHead title="Übersicht" />
          <div className="ds-content">
            <PageLayout main={
              <>
                <SectionHead title="Offene Rechnungen" count={2} />
                <Group>
                  <Row title="Stromrechnung" subtitle="Fällig am 31. Dez." value={<Amount value={1240.5} unit="CHF" />} href="/belege/1" />
                  <Row title="Nebenkosten" subtitle="Fällig am 15. Jan." value={<Amount value={480} unit="CHF" />} href="/belege/2" />
                </Group>
              </>
            } />
          </div>
        </AppShell>
      )}
    </PageProvider>
  );
}
```

Look up every component on its page before writing markup of your own; a block the module
has is never rebuilt in the app.

## Checks in CI

- `node scripts/design-check.mjs` fails on raw look values in app code: colours, lengths, radii,
  weights, durations, z-index, glass, gradients, inline style values and Tailwind arbitrary
  classes. Options: `--root` (the app), `--dir` (default `src`, repeatable), `--allow <glob>`. A
  real exception carries `design-allow: <reason>` on the line or the one before.
- The same run warns, without failing, about controls the module has: raw `<input>`, `<select>`,
  `<button>`, `<dialog>`, `<table>`, `<Field type="date">`, `confirm()`, unknown icon names.
  `--strict` (or `"designCheck": { "strict": true }` in `package.json`) makes them fail.
- An app with old findings freezes them: `node scripts/design-check.mjs --write-baseline` writes
  `design-baseline.json`; with `"designCheck": { "baseline": "design-baseline.json" }` only new
  findings fail, usage rules included. Fixed ones are listed; `--write-baseline` again takes them
  out and never adds new ones of a rule it knows.
- `frontend-registry check` with the Dockerfile's module list, so a changed registry file fails
  the build.
- The phone audit runs `designAudit()` from `e2e/foundation/design-audit.ts` (text floor, insets,
  contrast, overlap, page margin and the layout rules).
- Optional, for feedback while writing: the ESLint and Stylelint rules
  (the setup is on Getting started, Agents).

## The kit route

Add a `/_kit` route that renders `<DesignKit logo={…} />`. It shows every block, the app's
palette, its contrast table and the step between box and page, in light and dark. Look at it
after every brand change; the matrix and the design audit judge the same values.

## Migrating an existing app

1. Install `design` (or add it to the module list and `sync`), add the CSS imports and the brand
   file, write the presets on `<html>`.
2. Replace the shell (top bar, tabs, more menu, sidebar) with the `DesignShell` parts. Old global
   CSS goes into a layer `legacy` below `foundation`.
3. Replace lists, fields, sheets and states screen by screen; delete the app's CSS for them.
4. Move the remaining CSS onto tokens: `node scripts/design-codemod.mjs src/**/*.css` shows each
   change, `--write` applies it. Then run `design-check` in CI.
5. Add `designAudit()` to the phone audit and the `/_kit` route; set `build.cssTarget`.
6. Dark mode last, once the app's own visuals work in dark.

The full steps per release are in
[MIGRATING.md](https://github.com/platform-upstream/app-foundation/blob/main/MIGRATING.md).

## Rules

- MUST `apps.import-order` Import the foundation CSS, then `design-tokens.css`, `design.css`, then `brand.css` and the app's own CSS, in that order.
- MUST `apps.css-target` Set `build.cssTarget: ['safari17.5', 'chrome123', 'firefox128']` in `vite.config.ts`.
- MUST `apps.brand-layer` Keep raw colours and font names in `src/brand.css` only, wrapped in `@layer design.brand`.
- MUST `apps.theme-head` Load `profile-theme.js` in `<head>` before any stylesheet and keep the theme-color meta with `data-light`, `data-dark` and `data-from="body"`.
- MUST `apps.ci` Run `design-check` and `frontend-registry check` in CI and `designAudit()` in the phone audit.
- SHOULD `apps.kit` Keep a `/_kit` route with `DesignKit` and look at it after every brand change.
- NEVER `apps.edit-foundation` Never edit files in `src/foundation`, `scripts/design-*.mjs` or `e2e/foundation`; change the module upstream and `sync`.

## Related

- [Agents](https://platform-upstream.github.io/app-foundation/getting-started/agents.md)
- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Brands](https://platform-upstream.github.io/app-foundation/foundations/brands.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
