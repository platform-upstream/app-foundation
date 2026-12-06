# Registry module `design`

The shared design language of the first-party apps (direction F Kombi, balanced colour level;
handbook decision 0006). Contract and usage: `docs/design-language.md`. Reference app and device
matrix: `examples/design-lab/`.

| Source | Installed as |
|---|---|
| `tokens.css` | `src/foundation/design-tokens.css` |
| `components.css` | `src/foundation/design.css` |
| `Design.tsx`, `DesignShell.tsx`, `DesignKit.tsx` | `src/foundation/` |
| `design-core.ts`, `icons.ts` | `src/foundation/design-core.ts`, `src/foundation/design-icons.ts` |
| `design-check.mjs` | `scripts/design-check.mjs` |
| `design-audit.ts` | `e2e/foundation/design-audit.ts` |

Changing it: values only in `tokens.css` (every literal once, in the base level), components read
semantic and component tokens only; `frontendregistry/design_test.go` checks both, the Node tests
in `frontendregistry/testdata/design_*.mjs` check the logic and the audit rules. Then
`pnpm registry-sync` and `pnpm test:matrix` in `examples/design-lab/`.
