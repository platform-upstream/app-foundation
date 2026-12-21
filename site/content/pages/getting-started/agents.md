---
title: Agents
summary: How AI coding agents find components, tokens, icons and rules, and check their own UI code against the design system.
blurb: How coding agents find parts and check code.
order: 2
related: [getting-started/apps, foundations/tokens, foundations/icons, content/language]
---

Agents use the same sources as people, in forms they can read without a browser: a short index
in the app's `AGENTS.md`, Markdown and JSON files on this site, an MCP server and the lint rules
that run in CI.

## The AGENTS.md block

Every app that installs `design` gets a managed block in the `AGENTS.md` of its frontend target:
`frontend-registry` writes it between two markers and `check` fails when it is out of date, so
it always matches the pinned release. It stays under 8 KB and holds:

- where the docs, `llms.txt` and the MCP server are,
- the core rules (components first, tokens only, one main action, phone first, de-CH numbers),
- the component index with one line per component,
- the icon names,
- the checks to run.

Edit outside the markers only. A repository whose frontend lives in `web/` points its root
`AGENTS.md` or `CLAUDE.md` at `web/AGENTS.md`, so an agent that starts at the root reads the block
too.

## Files on this site

| File | What |
|---|---|
| `llms.txt` | the index: every page with its summary and the `.md` link |
| `llms-full.txt` | every page in one file |
| `<page>.md` | the Markdown twin of every page: append `.md` to the page URL (examples as code, widgets as tables, props tables appended) |
| `components.json` | every component with its import, props (type, default, description), rules and examples |
| `tokens.json` | all tokens as DTCG 2025.10, light values as defaults |
| `resolver.json`, `modes/*.json` | the DTCG resolver and the sets it combines (dark mode, brands) |
| `tokens-index.json` | every token with resolved values per mode and brand, and its contrast |
| `icons.json` | the valid icon names with English and German keywords |
| `rules.json` | every MUST, SHOULD and NEVER rule with its id, plus the lint rules |

Rule ids are stable (`forms.labels-on-top`, `tokens.only`); lint messages name them, so an agent
can open the rule behind an error.

## MCP server

The server runs over stdio and reads the same data. Started in the app's directory, this runs
the release its `go.mod` pins:

```bash
m=github.com/platform-upstream/app-foundation
go run $m/cmd/design-mcp@$(go list -m -f '{{.Version}}' $m)
```

<!-- widget: mcp-setup -->

Replace `latest` with the app's pinned version, so the answers match the installed files. Without
Go, the prebuilt binary of the same release (`releases/download/<version>/`) does the same as
`go run …`.

| Tool | What it returns |
|---|---|
| `search_components` | components and pages for a query ("list with amounts", "confirm delete") |
| `get_component` | one component: props, examples as code, rules, accessibility notes |
| `get_template` | a whole screen to start from (overview, list, list and detail, form, settings, first start) as TSX, or the list of them |
| `get_tokens` | tokens by prefix or name with resolved values per mode and brand |
| `find_icon` | icon names for a meaning ("bill", "upload") |
| `get_guideline` | a foundations, patterns, content or accessibility page as Markdown |
| `check_snippet` | runs the module's lint rules and design-check on a TSX or CSS snippet and lists findings with rule ids |

## Skills

Three agent skills carry the workflow into an agent that has no MCP server or reads skills
first: `design-build-page` (find the parts, build, check), `design-check-ui` (lint, checks,
screenshots, phone audit) and `design-upgrade` (move an app to a new release). They are published
for skill discovery at `.well-known/agent-skills/index.json`:

```bash
npx skills add https://platform-upstream.github.io/app-foundation
```

`--skill design-check-ui` picks one, `-a claude-code` names the agent. Each skill is a single
`SKILL.md`; read them on GitHub in `designdocs/data/skills`.

## Lint

`design-check` runs in CI and needs nothing but Node. ESLint and Stylelint report the same
problems while the code is written, with the same rule names. The usage
rules (all but the two on tokens) only warn in `design-check`; `--strict` or a baseline makes
them fail ([Checks in CI](../apps/)).

ESLint (`eslint.config.mjs`, ESLint 9+, flat config; `pnpm add -D eslint @typescript-eslint/parser`):

```js
import tsParser from '@typescript-eslint/parser';
import design from './scripts/eslint-design.mjs';
export default [
  { ignores: ['dist/**', 'src/foundation/**', 'e2e/foundation/**'] },
  { files: ['src/**/*.{ts,tsx}'], languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { design }, rules: design.configs.recommended.rules },
];
```

Own icon names (`registerIcons`): `'design/icon-name': ['error', { extra: ['myGlyph'] }]`.

Stylelint (`stylelint.config.mjs`; `pnpm add -D stylelint`):

```js
import stylelint from 'stylelint';
import design from './scripts/stylelint-design.mjs';
export default {
  ignoreFiles: ['src/foundation/**', 'src/brand.css', 'src/brand/**', 'dist/**'],
  plugins: design(stylelint),
  rules: design.recommended,
};
```

`design/undefined-token` reads the module's tokens from `src/foundation/design-tokens.css`
(option `tokens`: another path relative to the working directory).

| Lint rule | Checks rule |
|---|---|
| `design/no-raw-input`, `design/no-raw-textarea` | `field.kit-only` |
| `design/no-number-input` | `field.no-number` |
| `design/no-date-field` | `date.picker` |
| `design/no-raw-button` | `button.words` |
| `design/no-raw-select` | `select.kit-only` |
| `design/no-raw-dialog` | `sheet.module-only` |
| `design/no-raw-table` | `table.module-only` |
| `design/icon-name` | `icon.known-names` |
| `design/one-primary` | `button.one-primary` |
| `design/no-alert` | `feedback.no-alert` |
| `design/tokens-only` (both) | `tokens.only` |
| `design/undefined-token` | `tokens.defined` |
| `design/no-fixed-layer` | `layers.no-fixed` |

## Workflow for an agent

1. Look up: `search_components` or `llms.txt` for the block, `get_component` for its props and
   rules, `get_tokens` for any value, `find_icon` for a glyph. Read the pattern page for the
   situation (forms, lists, sheets, loading).
2. Build from the module's components and tokens; UI text in German with de-CH numbers.
3. Check: `check_snippet` while writing, then ESLint, Stylelint, `node scripts/design-check.mjs`
   and the typecheck.
4. Look: screenshots at 390 × 844 and 1440 × 900, light and dark, and read them. A phone screen
   that needs scrolling to reach the first real content, a cut label or a second filled button
   is a finding.

## Rules

- MUST `agents.look-up` Look up a component, token or icon (MCP server, `llms.txt`, the `.md` twin) before writing markup or a value of your own.
- MUST `agents.pin` Run the MCP server at the version in the app's `go.mod`, not `latest`, once the app pins one.
- MUST `agents.check` Leave ESLint, Stylelint, `design-check` and the typecheck green before reporting UI work as done.
- MUST `agents.screenshots` Check UI changes on screenshots at 390 and 1440 wide, light and dark.
- NEVER `agents.edit-block` Never edit the managed block in `AGENTS.md` or the registry files; `check` restores them.
