---
name: design-upgrade
description: "Move a React app to a newer release of app-foundation's design system (registry module `design`): bump the pin, sync the registry files, follow MIGRATING.md, fix what the checks find. Use when asked to update the design system, app-foundation or the foundation files."
---

# Move an app to a new release of the design system

1. Read what changed between the app's pin (`go.mod`, `github.com/platform-upstream/app-foundation`)
   and the target: the changelog https://platform-upstream.github.io/app-foundation/getting-started/changelog.md
   and the "Migrating to vX" sections of
   https://github.com/platform-upstream/app-foundation/blob/main/MIGRATING.md for every release in
   between. Note the steps marked for apps.
2. Bump the pin: `go get github.com/platform-upstream/app-foundation@vX.Y.Z && go mod tidy`.
3. Sync the registry files with the app's module list (the same as its Dockerfile's `check`):
   `go tool frontend-registry sync -target . -modules <modules>`. Review the diff of
   `src/foundation`, `scripts/` and `e2e/foundation`; never edit them by hand.
4. Do the app steps from MIGRATING.md (renamed props, moved tokens, new rules). Components marked
   `deprecated` (`get_component` shows status and replacement) move to their replacement.
5. Pin the MCP server to the new version (`design-mcp@vX.Y.Z` in the MCP config).
6. Run the `design-check-ui` skill: checks, codemod, screenshots at 390 and 1440, light and dark.
7. Commit the pin, the synced files and the app's changes together, naming the release.
