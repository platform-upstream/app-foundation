---
title: Changelog
summary: What changed in each release of app-foundation since the design module came (v1.23.0), newest first; the steps for apps are in MIGRATING.md.
order: 8
related: [getting-started/apps, getting-started/contributing]
---

Each release has one entry. The notes come from
[MIGRATING.md](https://github.com/platform-upstream/app-foundation/blob/main/MIGRATING.md), which
also holds the steps an app takes after the pin bump. A component page lists the releases that
changed it under "Changes"; its head shows since when it exists and when it last changed.

Releases follow SemVer: a minor release adds and fixes without breaking, a major one breaks and
says how to move. Apps pin a release in `go.mod` and sync with `go tool frontend-registry sync`.

<!-- changelog -->
