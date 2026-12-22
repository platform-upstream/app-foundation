---
name: design-check-ui
description: "Check a React app's UI against the design system of app-foundation (registry module `design`) before reporting UI work as done. Use after changing screens, styles or components in an app that installs `design`."
---

# Check UI against the design system

Run all of these; each names the rule behind a finding (`forms.labels-on-top`, `tokens.only`),
and the rule's page explains it (`rules.json` or `get_guideline`).

1. Lint and checks, all green:
   - `node scripts/design-check.mjs` (raw colours, lengths, radii in app code; its
     warnings are controls the module has: fix those in the code you touched). Never add to a
     `design-baseline.json`; after a fix, `--write-baseline` shrinks it
   - ESLint with `scripts/eslint-design.mjs`, Stylelint with `scripts/stylelint-design.mjs`
   - the typecheck (`tsc --noEmit`)
   - `go tool frontend-registry check -target . -modules <the app's modules>` (registry files untouched)
   - MCP `check_snippet` on a new component while writing it
2. Raw values left in CSS: `node scripts/design-codemod.mjs src/**/*.css` shows the token step for
   each; `--write` applies. Colours and shadows stay for a person to map to a role.
3. Look at it. Screenshots at 390 × 844 and 1440 × 900, light and dark, and read them:
   - the first real content without scrolling on the phone,
   - no cut label, no text under 14 px, no second filled button in a region,
   - no dark or tinted section inside a light page, no full-width button on a desktop,
   - no layout shift while loading (old content stays until the new one is there).
4. The phone audit: `designAudit()` from `e2e/foundation/design-audit.ts` in the app's e2e run
   (text floor, insets, touch targets, overflow).
5. Accessibility: one `h1`, labels on every field and icon button, focus visible, axe clean.

Report the commands run and their result, and the screenshot paths.
