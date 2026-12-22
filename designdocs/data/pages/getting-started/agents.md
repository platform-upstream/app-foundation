# Agents

> How AI coding agents find components, tokens, icons and rules, and check their own UI code against the design system.

Source: https://platform-upstream.github.io/app-foundation/getting-started/agents/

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

How to add the server, per client (one-click links where the client has them):

**Claude Code.**

In the app's repository (`--scope project` writes `.mcp.json` for everyone; `--scope user` for all your projects):

```bash
claude mcp add --transport stdio --scope project design -- go run github.com/platform-upstream/app-foundation/cmd/design-mcp@latest
```

**Claude Desktop.**

Settings, Developer, Edit Config opens `claude_desktop_config.json` (macOS `~/Library/Application Support/Claude/`, Windows `%APPDATA%\Claude\`, Linux `~/.config/Claude/`). Add the server, then quit and reopen the app:

```json
{
  "mcpServers": {
    "design": {
      "command": "go",
      "args": [
        "run",
        "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"
      ]
    }
  }
}
```

**Cursor.** One click: [Add to Cursor](cursor://anysphere.cursor-deeplink/mcp/install?name=design&config=eyJjb21tYW5kIjoiZ28iLCJhcmdzIjpbInJ1biIsImdpdGh1Yi5jb20vcGxhdGZvcm0tdXBzdHJlYW0vYXBwLWZvdW5kYXRpb24vY21kL2Rlc2lnbi1tY3BAbGF0ZXN0Il19).

Or by hand in `.cursor/mcp.json` (the project) or `~/.cursor/mcp.json` (all projects):

```json
{
  "mcpServers": {
    "design": {
      "command": "go",
      "args": [
        "run",
        "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"
      ]
    }
  }
}
```

**VS Code.** One click: [Install in VS Code](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522design%2522%252C%2522type%2522%253A%2522stdio%2522%252C%2522command%2522%253A%2522go%2522%252C%2522args%2522%253A%255B%2522run%2522%252C%2522github.com%252Fplatform-upstream%252Fapp-foundation%252Fcmd%252Fdesign-mcp%2540latest%2522%255D%257D).

Or from a terminal:

```bash
code --add-mcp '{"name":"design","type":"stdio","command":"go","args":["run","github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"]}'
```

Or in `.vscode/mcp.json` (GitHub Copilot agent mode):

```json
{
  "servers": {
    "design": {
      "type": "stdio",
      "command": "go",
      "args": [
        "run",
        "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"
      ]
    }
  }
}
```

**Codex.**

OpenAI Codex CLI:

```bash
codex mcp add design -- go run github.com/platform-upstream/app-foundation/cmd/design-mcp@latest
```

Or in `~/.codex/config.toml`:

```toml
[mcp_servers.design]
command = "go"
args = ["run", "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"]
```

**Gemini CLI.**

Gemini CLI (`-s project` for the repository only):

```bash
gemini mcp add -s user design go run github.com/platform-upstream/app-foundation/cmd/design-mcp@latest
```

Or in `.gemini/settings.json`:

```json
{
  "mcpServers": {
    "design": {
      "command": "go",
      "args": [
        "run",
        "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"
      ]
    }
  }
}
```

**Zed.**

In Zed's `settings.json`:

```json
{
  "context_servers": {
    "design": {
      "command": "go",
      "args": [
        "run",
        "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"
      ],
      "env": {}
    }
  }
}
```

**Other.**

Windsurf, Devin and most other clients read the same `mcpServers` shape from their MCP config file:

```json
{
  "mcpServers": {
    "design": {
      "command": "go",
      "args": [
        "run",
        "github.com/platform-upstream/app-foundation/cmd/design-mcp@latest"
      ]
    }
  }
}
```

**Prebuilt binary (no Go).** Every release carries the server for macOS, Linux and Windows:

[design-mcp-darwin-arm64](https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-darwin-arm64) (macOS, Apple silicon), [design-mcp-darwin-amd64](https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-darwin-amd64) (macOS, Intel), [design-mcp-linux-amd64](https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-linux-amd64) (Linux x86-64), [design-mcp-linux-arm64](https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-linux-arm64) (Linux ARM64), [design-mcp-windows-amd64.exe](https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-windows-amd64.exe) (Windows x64), [design-mcp-windows-arm64.exe](https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-windows-arm64.exe) (Windows ARM64), [checksums.txt](https://github.com/platform-upstream/app-foundation/releases/latest/download/checksums.txt) (SHA-256).

macOS and Linux: download the binary for this machine, check it against `checksums.txt` and put it on the PATH as `design-mcp` (`~/.local/bin`):

```bash
os=$(uname -s | tr '[:upper:]' '[:lower:]'); arch=$(uname -m)
case $arch in x86_64) arch=amd64 ;; aarch64) arch=arm64 ;; esac
base=https://github.com/platform-upstream/app-foundation/releases/latest/download
cd "$(mktemp -d)" && curl -fsSLO "$base/design-mcp-$os-$arch" -O "$base/checksums.txt"
grep " design-mcp-$os-$arch\$" checksums.txt | shasum -a 256 -c
mkdir -p ~/.local/bin && install -m 755 "design-mcp-$os-$arch" ~/.local/bin/design-mcp
```

Windows (PowerShell; ARM: `design-mcp-windows-arm64.exe`). Put `%USERPROFILE%\bin` on the PATH, or give the client the full path as the command:

```powershell
New-Item -ItemType Directory -Force "$HOME\bin" | Out-Null
Invoke-WebRequest https://github.com/platform-upstream/app-foundation/releases/latest/download/design-mcp-windows-amd64.exe -OutFile "$HOME\bin\design-mcp.exe"
```

Pin it like the Go module: `download/<version>` in place of `latest/download`, the version in the app's `go.mod`. A binary saved from a browser on macOS needs `xattr -d com.apple.quarantine design-mcp` once.

Then add it to the client as above with `design-mcp` in place of `go run …`, e.g. `claude mcp add --transport stdio --scope project design -- design-mcp`; in a config file `"command": "design-mcp", "args": []`.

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
them fail ([Checks in CI](https://platform-upstream.github.io/app-foundation/getting-started/apps.md)).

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

## Related

- [Apps](https://platform-upstream.github.io/app-foundation/getting-started/apps.md)
- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Icons](https://platform-upstream.github.io/app-foundation/foundations/icons.md)
- [Language](https://platform-upstream.github.io/app-foundation/content/language.md)
