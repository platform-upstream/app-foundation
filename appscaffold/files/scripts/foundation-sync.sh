#!/bin/sh
# Syncs the registry-owned frontend files (app-foundation's UI modules) after an app-foundation
# update: Renovate runs it as a postUpgradeTask (renovate.json), a human after `go get`. The
# targets and modules are the ones the Dockerfile checks, so check and sync never drift apart.
set -eu
cd "$(dirname "$0")/.."
grep -o 'frontend-registry check -target [^ ]* -modules [^ "]*' Dockerfile | sort -u |
  while read -r line; do
    # shellcheck disable=SC2046
    go tool $(echo "$line" | sed 's/ check / sync /')
    # The registry also pins npm packages in package.json. If it changed one, refresh the
    # lockfile (in the target or the nearest parent that holds it), or CI's
    # `pnpm install --frozen-lockfile` fails. pnpm's minimumReleaseAge stays in force: a pin
    # younger than that fails this task and Renovate retries on a later run. That is intended;
    # never bypass it.
    target=$(echo "$line" | sed 's/.* -target \([^ ]*\) .*/\1/')
    if ! git diff --quiet -- "$target/package.json"; then
      dir=$target
      while [ ! -f "$dir/pnpm-lock.yaml" ] && [ "$dir" != . ]; do dir=$(dirname "$dir"); done
      (cd "$dir" && pnpm install --lockfile-only --ignore-scripts) </dev/null
    fi
  done
