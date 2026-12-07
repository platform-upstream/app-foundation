# Registry module `design`

The shared design language of the first-party apps (direction F Kombi, balanced colour level;
handbook decision 0006). Contract and usage: `docs/design-language.md`. Reference app and device
matrix: `examples/design-lab/`.

Moving an app onto it: `docs/design-language.md` "Migrating an app" and the v1.23.0 entry of
`MIGRATING.md`. The brand blocks to start from (Paper, Finance, Omni, Acme) are in
`examples/design-lab/src/brand.css` and `src/fonts.css`; the kit (`/_kit`) shows what they give.

| Source | Installed as |
|---|---|
| `tokens.css` | `src/foundation/design-tokens.css` |
| `components.css` | `src/foundation/design.css` |
| `Design.tsx`, `DesignShell.tsx`, `DesignKit.tsx` | `src/foundation/` |
| `design-core.ts`, `icons.ts`, `icons.LICENSE.txt` | `src/foundation/design-core.ts`, `src/foundation/design-icons.ts`, `src/foundation/design-icons.LICENSE.txt` (Lucide, ISC; Feather part MIT) |
| `design-check.mjs`, `design-codemod.mjs` | `scripts/design-check.mjs`, `scripts/design-codemod.mjs` |
| `design-audit.ts` | `e2e/foundation/design-audit.ts` |

Overlays of the app's own: `<dialog>.showModal()` or a body portal with `--ds-z-overlay` (layer table in the docs); the audit rule `ds-overlay` catches a shell part on top of an open overlay. Sheets are opaque; glass is the preset `--brand-sheet: glass`, and `ds-no-glass` reports a `backdrop-filter` or a translucent open layer.

The files land in three folders (`src/foundation`, `scripts`, `e2e/foundation`): an image build
that runs `frontend-registry check` needs all three in its context.

Apps build with `build.cssTarget: ['safari17.5', 'chrome123', 'firefox120']` (keeps `light-dark()`),
put their brand file in `@layer design.brand` and pick presets with `--brand-shape/-list/-density/
-head/-nav/-surfaces/-sel/-accent2/-elevation` (attributes `data-ds-*`, see the docs).

Changing it: values only in `tokens.css` (every literal once, in the base level), components read
semantic and component tokens only; `frontendregistry/design_test.go` checks both, the Node tests
in `frontendregistry/testdata/design_*.mjs` check the logic and the audit rules. Then
`pnpm registry-sync` and `pnpm test:matrix` in `examples/design-lab/`.
