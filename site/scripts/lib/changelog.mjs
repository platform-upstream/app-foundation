// The changelog from MIGRATING.md: one "# Migrating to vX" heading per release, "## " sections,
// paragraphs and bullets under them. Gives the changelog page, the "Changes" of a component page
// (the bullets naming one of its components in backticks) and the last-changed release per
// component. Sections that list work per app ("Delete list per app") and "### " subsections
// (per-app steps) stay out: they speak of the apps, not of the kit.

const SKIP_SECTION = /delete list|per app|übergänge/i;

/** A note as the public reads it: without review ticket numbers, who found it and work-package names. */
export function publicText(text) {
  return text
    .replace(/\(([^()]*)\)/g, (m, inner) => {
      const parts = inner.split(/, /).filter((p) => !/^(F\d+(?:[-–]F?\d+)?(?: and F\d+)?|owner(?:'s)?(?: find)?(?: \d{4}-\d\d-\d\d)?|fundament register .*|open question to the owner)$/i.test(p.trim()));
      return parts.length === inner.split(/, /).length ? m : parts.length ? `(${parts.join(', ')})` : '';
    })
    .replace(/"Paket [A-Z]" of the controls review/g, 'Controls review')
    .replace(/Owner's find on /g, 'Found on ')
    .replace(/ +([.,;:])/g, '$1')
    .replace(/ {2,}/g, ' ');
}

/** Releases newest first: [{ version, blocks: [{ section, text }] }]. */
export function readChangelog(md) {
  const releases = [];
  let rel = null;
  let section = null;
  let skip = false;
  let block = null;
  let fence = false;
  const flush = () => { if (block && rel && !skip) rel.blocks.push({ section, text: publicText(block.join(' ').replace(/\s+/g, ' ').trim()) }); block = null; };
  for (const line of md.split('\n')) {
    if (line.startsWith('```')) { fence = !fence; flush(); continue; }
    if (fence) continue;
    let m;
    if ((m = /^# Migrating to (v\d+\.\d+\.\d+)/.exec(line))) {
      flush();
      rel = { version: m[1], blocks: [] };
      releases.push(rel);
      section = null; skip = false;
      continue;
    }
    if ((m = /^## (.+)$/.exec(line))) { flush(); section = m[1].trim(); skip = SKIP_SECTION.test(section); continue; }
    if (/^###+ /.test(line)) { flush(); skip = true; continue; }
    if (!line.trim()) { flush(); continue; }
    if (/^\s*[-*] /.test(line) && !/^\s{4,}/.test(line)) { flush(); block = [line.replace(/^\s*[-*] /, '')]; continue; }
    if (/^\s*\|/.test(line)) { flush(); continue; }
    (block ??= []).push(line.trim());
  }
  flush();
  return releases;
}

const mentionRe = new Map();
const mentions = (text, name) => {
  if (!mentionRe.has(name)) mentionRe.set(name, new RegExp(`\`<?${name}(?=[\`\\s.(>/])`));
  return mentionRe.get(name).test(text);
};

/** The releases whose notes name `component` in backticks, newest first: [{ version, texts }]. */
export function changesOf(releases, names) {
  const out = [];
  for (const r of releases) {
    const texts = r.blocks.filter((b) => names.some((n) => mentions(b.text, n))).map((b) => b.text);
    if (texts.length) out.push({ version: r.version, texts });
  }
  return out;
}

/** The newest release naming the component, or null. */
export function lastChanged(releases, name) {
  return releases.find((r) => r.blocks.some((b) => mentions(b.text, name)))?.version ?? null;
}

const cmp = (a, b) => {
  const pa = a.slice(1).split('.').map(Number);
  const pb = b.slice(1).split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
};
export const compareVersions = cmp;

/** The changelog as Markdown (the body of the generated changelog page). */
export function changelogMarkdown(releases, { since = 'v1.23.0', perRelease = 40 } = {}) {
  const out = [];
  for (const r of releases) {
    if (cmp(r.version, since) < 0) continue;
    out.push(`## ${r.version}`, '');
    let section;
    let n = 0;
    for (const b of r.blocks) {
      if (n >= perRelease) break;
      if (b.section !== section) {
        section = b.section;
        if (section) out.push('', `### ${section}`, '');
      }
      out.push(`- ${b.text}`);
      n++;
    }
    if (r.blocks.length > n) out.push(`- … ${r.blocks.length - n} more notes in MIGRATING.md.`);
    out.push('');
  }
  return out.join('\n');
}
