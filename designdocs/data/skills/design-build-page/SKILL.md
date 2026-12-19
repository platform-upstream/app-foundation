---
name: design-build-page
description: "Build or change a screen of a React app with the design system of app-foundation (registry module `design`). Use when writing UI in an app whose src/foundation holds Design.tsx: a new page, a form, a list, a sheet, a settings screen."
---

# Build a page with the design system

The app imports everything from `./foundation/Design.js` (shell parts from
`./foundation/DesignShell.js`). Never edit `src/foundation`; it is registry-owned.

## 1. Find the parts

- MCP server `design` (if set up): `search_components` with the need in plain words ("list with
  amounts", "Betrag eingeben", "confirm delete"), then `get_component` for props and rules,
  `get_guideline` for the pattern page, `get_template` for a whole screen to start from.
- Without MCP: https://platform-upstream.github.io/app-foundation/llms.txt, then the page's
  `.md` (append `.md` to any page URL), `components-index.json` to find a component.
- Start from a template when one fits (list and detail, settings, form, dashboard):
  https://platform-upstream.github.io/app-foundation/templates/overview.md

## 2. Build

- Components first: never a raw `<input>`, `<select>`, `<dialog>`, `<table>`, own tabs, sheets or
  spinners. Amounts and numbers: `NumberField`; dates: `DatePicker` (never `<Field type="date">`); fields side by
  side: `FieldRow`.
- Look values only as tokens (`var(--ds-*)`); raw colours only in `src/brand.css`.
- One filled (primary) button per region; on a desktop no full-width buttons.
- UI text in German, concrete; numbers and amounts de-CH (`12’500.50`).
- Icons only by name from icons.json (`icon="plus"`); `find_icon` finds one by meaning.
- Phone first: the first real content visible without scrolling at 390 × 844.

## 3. Check before you report

Run the `design-check-ui` skill, or at least `check_snippet` on the new code, ESLint, Stylelint,
`node scripts/design-check.mjs` and the typecheck.
