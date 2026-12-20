// One rule for where code may wrap, everywhere the site shows code (article blocks, example code,
// the MCP setup, the brand builder, inline code, token names): never at a hyphen (`--ds-radius-surface`,
// `-apple-system`, `app-foundation` stay whole), only at spaces, and inside a word after a "/" that
// follows a name (`app-foundation/cmd/…`, not `./`); a long word also at a "." (dotParts), "," or "|",
// a hash anywhere (in pieces of 8). Used by
// scripts/gen.mjs (static HTML) and the React widgets; the pieces add no text, so copying is unchanged.

/** A piece longer than this may break at its dots too: a shorter one (`platform-upstream.github.io/`)
 *  moves to the next line whole. */
export const LONG = 28;
/** A word longer than this may break after an "=" before a value. */
export const MID = 16;
/** A word longer than this may break after a call's "(": a longer one does not fit a 320 phone's code
 *  line after its hanging indent (in a block, half the line's indent counts too). */
export const CALL = 26;

// Always: after a "/" that follows a name or a URL's "://", between two tags (`><`, in HTML text `&gt;&#x3C;`) and
// around a tag's text (`>Speichern</`). A long word also after its commas and pipes, before a type
// argument (`Props<T>`), before a selector's `:is(`/`:has(` and before `[` after `)`; its dots are
// dotParts' (per piece, so a host before a "/" stays whole when it fits).
const TAGS = String.raw`(?<=>|&gt;)(?=<|&lt;|&#x3C;|\w)|(?<=\w)(?=<\/|&lt;\/|&#x3C;\/)`;
const CUT = new RegExp(String.raw`(?<=\w\/|:\/\/)(?=[\w.@<{"'])|` + TAGS);
const CUT_LONG = new RegExp(CUT.source + String.raw`|(?<=[,|])(?=[^\s,|])|(?<=[a-z])(?=<[A-Z])|(?<=[\w\])])(?=:(?:is|has|not|where)\()|(?<=\))(?=\[)`);
// A word over MID characters also after an "=" before a string or "{" (`content=` `"width=device-width,`)
const CUT_MID = String.raw`(?<=[\w$]=)(?=["'{])`;
// A word over CALL characters also after a call's "(" (not an empty "()", not before a selector's
// `.class`, `:is(` or `[attr]`): `var(--ds-radius-surface);` stays whole and wraps at the space before it
const CUT_CALL = String.raw`(?<=[\w$]\()(?=[^)\s.:\[])`;
const CUT_M = new RegExp(CUT.source + '|' + CUT_MID);
const CUT_M_CALL = new RegExp(CUT_M.source + '|' + CUT_CALL);
const CUT_LONG_M = new RegExp(CUT_LONG.source + '|' + CUT_MID + '|' + CUT_CALL);
// A piece still over LONG after all that may break after an "=" before a name (`interactive-widget=`
// `resizes-content`)
const CUT_EQ = /(?<=\w=)(?=\w)/;

/** A run of base64 or hex this long (with digits and both cases) is a hash: it wraps anywhere, in
 *  pieces of HASH_PIECE characters, instead of running out of the column. */
export const HASH = 20;
const HASH_PIECE = 8;
const HASH_RE = new RegExp(String.raw`[A-Za-z0-9+/]{${HASH},}={0,2}`);
const isHash = (h: string) => /\d/.test(h) && /[A-Z]/.test(h) && /[a-z]/.test(h);

// A dot breaks only before a part of 6 characters or more: a file name keeps its extension and a host its
// top-level domain (`scroll-edges.css'`, `github.com/` stay whole, the "/" is the place to wrap), and
// never inside a last path segment that is a file name (`controls.spec.ts`, `types.d.ts`); a host keeps
// its ":port" (`cluster.local:<port>`).
// A part after a dot that is a file's extension or a host's top-level domain, or a last path
// segment that is a file name: the dot before it never breaks
const FILE_END = /^[A-Za-z_]\w{0,4}(?:['"\x60;,):]*$|[\/:])|^[A-Za-z_][\w-]*(?:\.\w{1,4})+(?:['"\x60;,):]|$)/;
// A rule id (`search-filter.no-blank-while-searching`): wraps after a hyphen of its name, never at its dot
/** In a code block, a URL's host longer than this may wrap before its dots. */
const HOST = 20;
const RULE_ID = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*[^\w-]*$/;

/** A segment over LONG characters split at its dots. A host (in a URL) wraps before a dot, the dot
 *  leading the next line as a continuation (the URL rule of the Chicago Manual of Style; in a code
 *  block one over HOST already: a block's line after its indent is narrower than inline code's); a name
 *  chain (`identity.Options.ServiceTokens`, `dialog.ds-sheet[…]`) before one, the first member
 *  staying with its object when there are more; a rule id after the hyphens of its name. */
function dotParts(seg: string, url: boolean, block: boolean): string[] {
  if (seg.length <= (url && block ? HOST : LONG)) return [seg];
  if (RULE_ID.test(seg)) {
    const dot = seg.indexOf('.');
    return [seg.slice(0, dot + 1) + seg.slice(dot + 1).split(/(?<=-)(?=[a-z0-9])/)[0], ...seg.slice(dot + 1).split(/(?<=-)(?=[a-z0-9])/).slice(1)];
  }
  const at: number[] = [];
  for (let i = 1; i < seg.length - 1; i++) {
    if (seg[i] !== '.' || !(url ? /\w/ : /[\w\])>]/).test(seg[i - 1]!) || !/[A-Za-z_]/.test(seg[i + 1]!) || FILE_END.test(seg.slice(i + 1))) continue;
    at.push(i);
  }
  if (!url && at.length > 1) at.shift();
  const out: string[] = [];
  let from = 0;
  for (const i of at) { out.push(seg.slice(from, i)); from = i; }
  out.push(seg.slice(from));
  return out.filter(Boolean);
}

/** Splits a word (no whitespace) into pieces that never break inside. */
function wordParts(run: string, block: boolean): string[] {
  const h = HASH_RE.exec(run);
  if (h && isHash(h[0])) {
    // pieces of the hash; a short lead (`'sha256-`) and tail (`='`) stay on a piece of it
    const chunks = h[0].match(new RegExp(`.{1,${HASH_PIECE}}`, 'g'))!;
    const pre = run.slice(0, h.index), post = run.slice(h.index + h[0].length);
    const head = pre.length <= 12 ? [pre + chunks.shift()!] : [...wordParts(pre, block), chunks.shift()!];
    if (post.length <= 3) chunks.push(chunks.pop()! + post);
    return [...head, ...chunks, ...(post.length > 3 ? wordParts(post, block) : [])].filter(Boolean);
  }
  const out: string[] = [];
  const url = run.includes('://');
  for (const p of run.split(run.length > LONG ? CUT_LONG_M : run.length > CALL ? CUT_M_CALL : run.length > MID ? CUT_M : CUT)) {
    if (!p) continue;
    for (const d of run.length > LONG ? dotParts(p, url, block) : [p]) out.push(...(d.length > LONG ? d.split(CUT_EQ) : [d]));
  }
  return out.filter(Boolean);
}

/** Splits a run of code into whitespace runs and pieces that never break inside. Two pieces in a row
 *  belong to one word: a line may wrap between them. */
export function codeParts(text: string, block = false): string[] {
  const out: string[] = [];
  for (const run of text.split(/(\s+)/)) {
    if (!run) continue;
    if (/^\s+$/.test(run)) { out.push(run); continue; }
    out.push(...wordParts(run, block));
  }
  return out;
}

const space = (s: string) => /^\s+$/.test(s);

/** Renders pieces: whitespace as it is, every other piece through `piece`, with `wbr` between two
 *  pieces of one word (a string for HTML, an element factory for React). */
export function joinPieces<T>(parts: string[], piece: (p: string, i: number) => T, wbr: T | ((i: number) => T)): (T | string)[] {
  const out: (T | string)[] = [];
  parts.forEach((p, i) => {
    if (space(p)) { out.push(p); return; }
    if (i > 0 && !space(parts[i - 1]!)) out.push(typeof wbr === 'function' ? (wbr as (i: number) => T)(i) : wbr);
    out.push(piece(p, i));
  });
  return out;
}

/** The pieces as HTML: each piece in a `.docs-nw` span, a `<wbr>` between two pieces of one word.
 *  `text` is HTML text already (entities stay as they are; they hold no space, slash or dot). */
export function codePiecesHtml(text: string, block = false): string {
  return joinPieces(codeParts(text, block), (p) => `<span class="docs-nw">${p}</span>`, '<wbr>').join('');
}

/** Highlighted code (shiki HTML): every text run split into whole pieces, and each line gets its
 *  leading indent (in characters) as `--docs-indent` so a wrapped line hangs under its own start,
 *  not the box's. */
export function codeBreaks(html: string): string {
  // A tag's end and the next tag's start in two highlighted tokens (`>` `<`) are a place to wrap
  // too: marked at the token edges, then a <wbr> between the tokens
  // A token that ends in a hyphen (a minus before a name: `-b.amount`) stays on the line of the
  // token after it: both go into one .docs-nw when that one is a single piece
  // So is a call chain before its next member (`).includes(`)
  // A long word (over MID) may also wrap between two tokens: before a member that follows a member
  // (`design.configs` `.recommended` `.rules`; the first member stays with its object) and after an "="
  // before a string or "{"; a word over CALL (with half the line's indent) also after a call's "("
  // (marked at the token's start)
  const texts = [...html.matchAll(/>([^<]+)</g)].map((m) => m[1]!.replace(/&#x3C;|&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'"));
  let k = 0;
  let before = '';
  const lines = html.replace(/>([^<]+)</g, (_, t: string) => {
    const i = k++;
    if (texts[i]!.includes('\n')) before = '';
    // The rest of this word: the tokens from here up to the first space
    let after = '';
    for (let j = i; j < texts.length && !/\s/.test(after); j++) after += texts[j];
    const word = (/\S*$/.exec(before)![0] + /^\S*/.exec(after)![0]).length;
    const call = word + indentOf(before) / 2 > CALL;
    const brk = word > MID && !/-$/.test(before) && (
      (/^\.[A-Za-z_$]/.test(after) && /[\w$\])]\.[\w$]+$/.test(before))
      || (call && /[\w$]\($/.test(before) && /^[^)\s]/.test(after))
      || (/[\w$]=$/.test(before) && /^["'{]/.test(after)));
    // A token that opens a call's arguments itself (CSS: `var` `(--ds-color-text-accent)`) may wrap after its "(" in a word over CALL
    const open = call && /[\w$]$/.test(before) && /^\([^)\s]/.test(t);
    before += texts[i]!.replace(/^[^\n]*\n/, '');
    return `>${brk ? '\u0001' : ''}${/^(&lt;|&#x3C;)/.test(t) ? '\u0003' : ''}${/^\.\w/.test(t) ? '\u0006' : ''}${open ? `${codePiecesHtml('(', true)}<wbr>${codePiecesHtml(t.slice(1), true)}` : codePiecesHtml(t, true)}${/(>|&gt;)$/.test(t) ? '\u0002' : ''}${/\)$/.test(t) ? '\u0005' : ''}${/-$/.test(t) ? '\u0004' : ''}<`;
  })
    .replace(/((?:<\/span>)+)((?:<span[^>]*>)*)\u0001/g, '$1<wbr>$2')
    .replace(/\u0002((?:<\/span>)*)((?:<span[^>]*>)*)\u0003/g, '$1<wbr>$2')
    .replace(/\u0005((?:<\/span>)*)((?:<span[^>]*>)*)\u0006/g, '$1<wbr>$2')
    .replace(/(<span style="[^"]*">(?:<span class="docs-nw">[^<]*<\/span>|<wbr>)*)\u0004<\/span>(<span style="[^"]*"><span class="docs-nw">[^<\s]*<\/span><\/span>)/g, '<span class="docs-nw">$1</span>$2</span>')
    .replace(/[\u0001-\u0006]/g, '');
  return lines.replace(/<span class="line">([\s\S]*?)(?=<span class="line">|<\/code>)/g, (whole: string, body: string) => {
    const indent = indentOf(body.replace(/<[^>]+>/g, ''));
    if (!indent) return whole;
    // The leading spaces in a .docs-ind of their own: a phone draws them narrower (site.css)
    return whole.replace(/^<span class="line">((?:<span[^>]*>)*)([ \t]+)/, `<span class="line" style="--docs-indent:${indent}">$1<span class="docs-ind">$2</span>`);
  });
}

/** The leading indent of a line in characters (a tab counts 2, as the site's tab-size). */
export function indentOf(line: string): number {
  return [.../^[ \t]*/.exec(line)![0]].reduce((n, c) => n + (c === '\t' ? 2 : 1), 0);
}

/** Inline code: up to LONG characters one piece that never breaks; longer code wraps at its spaces
 *  and, inside a word, after a slash or a dot (codeParts). */
export function inlineParts(text: string): string[] {
  return text.length <= LONG ? [text] : codeParts(text);
}

/** A block of one line short enough to stay one line on a 320 phone: its copy button is centred
 *  beside it (site.css); a longer one may wrap and keeps the button at the top. */
export function shortCode(code: string): boolean {
  const t = code.replace(/\n$/, '');
  return !t.includes('\n') && t.length <= 24;
}
