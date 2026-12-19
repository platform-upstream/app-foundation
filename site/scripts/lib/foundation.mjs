// The site is a registry consumer like any app: the files of the modules it uses are copied from
// frontendregistry/sources into site/src/foundation (and scripts/) exactly as frontend-registry
// installs them, so the site always shows the registry source of this commit. The copies are
// build output (git-ignored), never edited.
import { readFileSync, mkdirSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function registryManifest(repo) {
  return JSON.parse(readFileSync(join(repo, 'frontendregistry', 'registry.json'), 'utf8'));
}

/** The modules `names` with everything they require. */
export function withRequires(manifest, names) {
  const out = new Set(names);
  for (let changed = true; changed;) {
    changed = false;
    for (const n of [...out]) for (const r of manifest.modules[n]?.requires ?? []) if (!out.has(r)) { out.add(r); changed = true; }
  }
  return out;
}

/** Copies the module files below `target`, only files under src/ (the site has no scripts/e2e
 *  of its own); returns the list of written targets. Unchanged files are not rewritten (Vite's
 *  watcher stays quiet). */
export function installFoundation(repo, target, modules) {
  const manifest = registryManifest(repo);
  const selected = withRequires(manifest, modules);
  const written = [];
  for (const f of manifest.files) {
    if (!selected.has(f.module) || !f.target.startsWith('src/')) continue;
    const data = readFileSync(join(repo, 'frontendregistry', f.source));
    const out = join(target, f.target);
    if (existsSync(out) && readFileSync(out).equals(data)) { written.push(f.target); continue; }
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, data);
    written.push(f.target);
  }
  // Files of modules the site no longer installs go, so a local build sees what CI sees
  const dir = join(target, 'src', 'foundation');
  const keep = new Set(written.filter((t) => t.startsWith('src/foundation/')).map((t) => t.slice('src/foundation/'.length)));
  if (existsSync(dir)) for (const n of readdirSync(dir)) if (!keep.has(n)) rmSync(join(dir, n), { recursive: true, force: true });
  return written;
}
