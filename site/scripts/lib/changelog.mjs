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

/** A list item or paragraph: its words, its number in an ordered list, the items indented under it. */
const node = (indent, n = null) => ({ indent, n, lines: [], children: [] });
const finish = (nd) => ({
  text: publicText(nd.lines.join(' ').replace(/\s+/g, ' ').trim()),
  ...(nd.n != null ? { n: nd.n } : {}),
  children: nd.children.map(finish),
});

/** Releases newest first: [{ version, blocks: [{ section, sub, text, n?, children }] }]. `sub` is the
 *  lead the note stands under ("Changed", "New (`Design.tsx`)", "directory (Start, Apps, Matrix)"):
 *  a short paragraph that ends on a colon. Bullets and numbered steps indented under an item are
 *  its `children` (same shape, nested). */
export function readChangelog(md) {
  const releases = [];
  let rel = null;
  let section = null;
  let skip = false; // a section, ### subsection or lead about the apps, not the kit
  let sub = null;
  let subSkip = false;
  let subList = false; // a list stood under the lead: a paragraph after it no longer belongs to it
  let para = null; // lines of a paragraph
  let stack = []; // open list items, outermost first
  let fence = null; // lines of a code block
  let blank = false;
  const keep = () => rel && !skip && !subSkip;
  const flushPara = () => {
    if (!para) return;
    const text = para.join(' ').replace(/\s+/g, ' ').trim();
    para = null;
    if (/:$/.test(text) && text.length <= 120) {
      sub = publicText(text.replace(/:$/, ''));
      subSkip = SKIP_SECTION.test(text);
      subList = false;
      return;
    }
    if (subList) { sub = null; subSkip = false; subList = false; }
    if (keep()) rel.blocks.push({ section, sub, text: publicText(text), children: [] });
  };
  const endList = () => {
    if (stack.length && keep()) rel.blocks.push({ section, sub, ...finish(stack[0]) });
    stack = [];
  };
  const endAll = () => { flushPara(); endList(); };
  for (const line of md.split('\n')) {
    const indent = /^ */.exec(line)[0].length;
    if (/^\s*```/.test(line)) {
      if (!fence) { fence = []; continue; }
      // A code block inside a note: its text as inline code (the steps keep their hash or command)
      const code = fence.map((l) => l.trim()).filter(Boolean).join(' ');
      fence = null;
      const tick = code.includes('`') ? '``' : '`';
      const target = stack.length ? [...stack].reverse().find((s) => s.indent < indent) ?? stack[0] : null;
      if (code && target) target.lines.push(`${tick}${tick === '``' ? ' ' : ''}${code}${tick === '``' ? ' ' : ''}${tick}`);
      else if (code && para) para.push(`${tick}${code}${tick}`);
      continue;
    }
    if (fence) { fence.push(line); continue; }
    let m;
    if ((m = /^# Migrating to (v\d+\.\d+\.\d+)/.exec(line))) {
      endAll();
      rel = { version: m[1], blocks: [] };
      releases.push(rel);
      section = null; skip = false; sub = null; subSkip = false; subList = false;
      continue;
    }
    if ((m = /^## (.+)$/.exec(line))) { endAll(); section = m[1].trim(); skip = SKIP_SECTION.test(section); sub = null; subSkip = false; subList = false; continue; }
    if (/^###+ /.test(line)) { endAll(); skip = true; continue; }
    if (!line.trim()) { flushPara(); blank = true; continue; }
    const wasBlank = blank;
    blank = false;
    if (/^\s*\|/.test(line)) { endAll(); continue; }
    if ((m = /^(\s*)(?:[-*]|(\d+)\.) (.*)$/.exec(line))) {
      flushPara();
      const nd = node(indent, m[2] != null ? Number(m[2]) : null);
      nd.lines.push(m[3]);
      if (!stack.length || indent <= stack[0].indent) { endList(); stack = [nd]; subList = true; continue; }
      while (stack.at(-1).indent >= indent) stack.pop();
      stack.at(-1).children.push(nd);
      stack.push(nd);
      continue;
    }
    if (stack.length && (!wasBlank || indent > 0)) {
      // The words go on the innermost item they are indented under
      ([...stack].reverse().find((s) => s.indent < indent) ?? stack[0]).lines.push(line.trim());
      continue;
    }
    endList();
    (para ??= []).push(line.trim());
  }
  endAll();
  return releases;
}

const mentionRe = new Map();
const mentions = (text, name) => {
  if (!mentionRe.has(name)) mentionRe.set(name, new RegExp(`\`<?${name}(?=[\`\\s.(>/])`));
  return mentionRe.get(name).test(text);
};
const mentionsDeep = (b, name) => mentions(b.text, name) || b.children.some((c) => mentionsDeep(c, name));

/** The releases whose notes name one of `names` in backticks (in the note or an item under it),
 *  newest first: [{ version, notes }] with the whole notes ({ text, n?, children }). */
export function changesOf(releases, names) {
  const out = [];
  for (const r of releases) {
    const notes = r.blocks.filter((b) => names.some((n) => mentionsDeep(b, n)));
    if (notes.length) out.push({ version: r.version, notes });
  }
  return out;
}

/** The newest release naming the component, or null. */
export function lastChanged(releases, name) {
  return releases.find((r) => r.blocks.some((b) => mentionsDeep(b, name)))?.version ?? null;
}

/** The oldest release naming the component, or null: when it came, for a component that
 *  content/component-status.yaml does not list. */
export function firstNamed(releases, name) {
  return releases.findLast((r) => r.blocks.some((b) => mentionsDeep(b, name)))?.version ?? null;
}

const cmp = (a, b) => {
  const pa = a.slice(1).split('.').map(Number);
  const pb = b.slice(1).split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
};
export const compareVersions = cmp;

/** The changelog as Markdown (the body of the generated changelog page): a release per `##`, its
 *  sections as `###`, a lead such as "Changed" as a bold line over its list, items nested. */
export function changelogMarkdown(releases, { since = 'v1.23.0', perRelease = 40 } = {}) {
  const out = [];
  for (const r of releases) {
    if (cmp(r.version, since) < 0) continue;
    out.push(`## ${r.version}`, '');
    const total = r.blocks.reduce((sum, b) => sum + count(b), 0);
    let section;
    let sub = null;
    let n = 0;
    const item = (b, pad) => {
      if (n >= perRelease) return;
      const marker = b.n != null ? `${b.n}.` : '-';
      out.push(`${pad}${marker} ${b.text}`);
      n++;
      for (const c of b.children) item(c, pad + ' '.repeat(marker.length + 1));
    };
    for (const b of r.blocks) {
      if (n >= perRelease) break;
      if (b.section !== section) {
        section = b.section;
        sub = null;
        if (section) out.push('', `### ${section}`, '');
      }
      if (b.sub !== sub) {
        sub = b.sub;
        if (sub) out.push('', /^\*\*/.test(sub) ? `${sub}:` : `**${sub}:**`, '');
      }
      item(b, '');
    }
    if (total > n) out.push('', `… ${total - n} more notes in MIGRATING.md.`);
    out.push('');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

const count = (b) => 1 + b.children.reduce((sum, c) => sum + count(c), 0);
