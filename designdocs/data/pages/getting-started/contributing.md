# Contributing

> How to report a problem, change a page or an example, add a component and get it released; the checks every change passes.

Source: https://platform-upstream.github.io/app-foundation/getting-started/contributing/

The design system lives in one public repository,
[app-foundation](https://github.com/platform-upstream/app-foundation). The components and tokens
are the registry module `design` (`frontendregistry/sources/design`), this site is `site/`, the
agent data and the MCP server are generated from both.

## Report a problem

Every page has **Report a problem** under its title: it opens a GitHub issue with the page's
address filled in. Say what you saw, at which width (390 phone, 1440 desktop), light or dark,
and in which browser. A screenshot with demo data helps; never one with real data.

## Change a page

Every page has **Edit this page**: it opens the page's Markdown on GitHub. Pages are in
`site/content/pages` (guides) and `site/content/components` (one per component). The front matter
holds title, summary and the related pages; the body is Markdown with three additions:

| Write | Gives |
|---|---|
| `**Example: Variants.** The eight variants. primary once per region; secondary is the default.

```tsx
import { Button } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button variant="primary">Speichern</Button>
      <Button>Abbrechen</Button>
      <Button variant="tinted">Als Fokus</Button>
      <Button variant="ink" icon="check">Erledigt</Button>
      <Button variant="quiet">Später</Button>
      <Button variant="text">Ändern</Button>
      <Button variant="danger">Löschen</Button>
      <Button variant="danger-quiet">Entfernen</Button>
    </div>
  );
}
```` | a live example from `site/content/examples/button/variants.tsx` |
| `::: do button/one-primary` … `:::` | one half of a do and don't pair |
| ``- MUST `button.one-primary` …`` | a rule with a stable id (`rules.json`, the MCP server) |

Examples are real components: a `.tsx` file with a default export, a `// title:` and a
`// description:` line. They speak German and show demo data only.

## Add a component

1. Export it from `Design.tsx` (or `DesignShell.tsx`) with TSDoc on the component and every prop:
   the props table, `components.json` and the MCP server read it.
2. Give it a page in `site/content/components` (front matter `components: [Name]`), at least one
   example and German search terms in `site/content/component-keywords.yaml`.
3. A new component shows "New" in the menu for two releases. Add it to
   `site/content/component-status.yaml` with `status: beta` while its API may still change.
4. Run `pnpm gen` in `site/` and commit the generated files.

## Checks

| Where | Run | Checks |
|---|---|---|
| `site/` | `pnpm check` | generated files fresh, types, the site's tests, the build, every page in Chromium (no error, no layout shift, no text under 14 px, axe) |
| repository | `go vet ./... && go test -race ./...` | the MCP server and its data |
| repository | `ci/check.sh` | everything above, the registry, no platform or personal names |

Look at the change at 390 and 1440 px, light and dark, before you push.

## Release

Commits go to `main` with a trailer `Release: none`, `patch` or `minor` (`major` only when both
platform owners agree). A change to a module or the MCP server is at least `patch`; a docs-only
change is `none` and goes live on this site without a release. Each release gets one heading in
`MIGRATING.md` with what apps do after the pin bump; the [changelog](https://platform-upstream.github.io/app-foundation/getting-started/changelog.md) is built from it.
CI tags the release after it passes; nobody tags by hand.

## Related

- [Changelog](https://platform-upstream.github.io/app-foundation/getting-started/changelog.md)
- [Agents](https://platform-upstream.github.io/app-foundation/getting-started/agents.md)
- [Accessibility](https://platform-upstream.github.io/app-foundation/accessibility.md)
