#!/usr/bin/env bash
# Every check of this module, the same locally and in CI (ci/Dockerfile, the verify build a
# platform runs for each pull request). Run it before a release tag. The scaffolded app's Docker
# build and image run need a container runtime and stay a local step (README).
set -euo pipefail
cd "$(dirname "$0")/.."
echo "== gofmt"; test -z "$(gofmt -l $(git ls-files '*.go'))" || { gofmt -l $(git ls-files '*.go'); exit 1; }
echo "== vet";   go vet ./...
echo "== tests (race; includes the scaffolded app's own vet and tests)"; go test -race ./...
# The reference app of the design module: registry check, typecheck, design-check and build
# (pnpm check). The device matrix (pnpm test:matrix, DESIGN_LAB_MATRIX=1 for TestDesignLab) needs
# WebKit, Chromium and Firefox and stays a step by hand before a release of `design`.
echo "== design lab (examples/design-lab: pnpm check)"
(cd examples/design-lab && CI=1 pnpm install --frozen-lockfile --reporter=silent && pnpm check)
# The docs site of `design` (site/): generated agent data and AGENTS block up to date with the
# sources, typecheck, tests (lint rules, data), prerendered build, its link check and the browser
# check (every page in Chromium; skipped with a note where Playwright has no Chromium, required in
# the Pages workflow). GitHub Pages publishes the same build (.github/workflows/pages.yml).
echo "== docs site (site: pnpm check)"
(cd site && CI=1 pnpm install --frozen-lockfile --reporter=silent && pnpm check)
echo "== govulncheck"; go run golang.org/x/vuln/cmd/govulncheck@latest ./...
echo "== no platform or personal names (ci/nameguard.go: the words only as hashes)"
go run ci/nameguard.go -- . ':!frontendregistry/sources/template/pnpm-lock.yaml' ':!MIGRATING.md' \
  || { echo "platform or personal names in upstream code"; exit 1; }
echo "all checks passed"
