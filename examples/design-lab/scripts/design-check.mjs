#!/usr/bin/env node
// Design check (app-foundation registry module `design`). Registry-owned: do not edit in an
// application; `frontend-registry check` fails on any change. Run in the app's CI:
//
//   node scripts/design-check.mjs                      # scans src/
//   node scripts/design-check.mjs --dir web/src --allow 'src/legacy/**'
//   node scripts/design-check.mjs --root web --allow 'src/legacy/**'
//
// Fails (exit 1) on raw look values in app code outside the token files: colours (also as a var()
// fallback), lengths for spacing, sizes, borders, transforms, radii and type, font weights (bold
// and numbers), line heights, shadows with a raw length or colour, durations, easing curves,
// z-index, backdrop filters and gradients in CSS, and a :has() on html, :root, body or .app-shell*
// (an attribute instead: it restyles the whole document on every change below it); hex/rgb colours, inline style values (lengths,
// sizes, z-index, colours, shadows, transitions, weights), backdropFilter, gradients and Tailwind
// arbitrary or palette values in TS/TSX. The app reads tokens (var(--ds-*)) instead. Media and
// container queries are layout, not looks: their widths pass.
//
// Also fails on a var(--ds-*) without a fallback that no file defines (a typo or a size the scale
// does not have, var(--ds-size-160)): the browser drops the whole declaration without a word. The
// definitions are read from every scanned file, the module's own (src/foundation) included; with
// no token file among them (no --ds-color-text) this rule is off.
//
// Paths: --root is the app (package.json, the globs below); --dir (repeatable, default src) is
// scanned under it. Globs match relative to the root and to the parent of each --dir, so
// --dir web/src from a repository root treats web/src/foundation like src/foundation.
//
// Allowed without a mark: src/foundation/** (registry modules) and the brand file(s) src/brand.css,
// src/brand/** (the app's --brand-* values and component-token overrides). Narrow exceptions:
//   a line comment with  design-allow: <reason>  on the line or the line before
//   a file comment with  design-allow-file: <reason>  in its first five lines (drawn artwork,
//   a print page, a camera layer)
//   --allow <glob> (repeatable) or package.json "designCheck": { "allow": [globs] }
// A reason is required; an empty one does not count.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_ALLOW = ['src/foundation/**', 'src/brand.css', 'src/brand/**', '**/*.test.*', '**/*.spec.*', 'e2e/**'];

const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/;
// CSS named colours (transparent, currentColor and the system colours are not looks of their own).
const NAMED_COLOR = new RegExp(`(?<![\\w-])(?:${'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ').join('|')})(?![\\w-])`, 'i');
const COLOR_PROPS = /^(?:color|background(?:-color|-image)?|border(?:-[\w]+)*(?:-color)?|outline(?:-color)?|fill|stroke|(?:box|text)-shadow|text-decoration(?:-color)?|caret-color|accent-color|column-rule(?:-color)?|--[\w-]+)$/;
const GRADIENT = /\b(?:repeating-)?(?:linear|radial|conic)-gradient\(/;
const LENGTH = /(?<![\w.-])-?(?:\d*\.)?\d+(?:px|rem|em)\b/;
const NONZERO_LENGTH = (v) => {
  const m = v.match(new RegExp(LENGTH.source, 'g')) ?? [];
  return m.some((x) => parseFloat(x) !== 0);
};
const DURATION = /(?<![\w.-])(?:\d*\.)?\d+m?s\b/;
const EASING = /\b(?:cubic-bezier|steps|linear)\(/;
const SPACING_PROPS = /^(?:margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left|scroll-margin|scroll-padding)(?:-[\w-]+)?$/;
// Sizes, borders, outlines and transforms: a width of 37px is as much a look value as a gap.
const SIZE_PROPS = /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|flex(?:-basis)?|grid-(?:template|auto)-(?:columns|rows)|grid-template|grid|column-width|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-width)?|outline(?:-width|-offset)?|transform|translate|perspective|background-size|background-position|text-underline-offset|text-decoration-thickness|stroke-width)$/;
const WEIGHT_WORD = /^(?:bold|bolder|lighter)$/i;
const TYPE_PROPS = /^(?:font-size|line-height|letter-spacing|word-spacing|text-indent)$/;
const RADIUS_PROPS = /^border(?:-[\w]+)*-radius$|^border-radius$/;

/** Glob (**, *) to RegExp over forward-slash paths. */
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') { re += '.*'; i++; if (glob[i + 1] === '/') i++; }
      else re += '[^/]*';
    } else if ('.+^$()[]{}|\\?'.includes(c)) re += `\\${c}`;
    else re += c;
  }
  return new RegExp(`^${re}$`);
}

function allowedLines(text) {
  const lines = text.split('\n');
  const allowed = new Set();
  lines.forEach((l, i) => {
    const m = /design-allow:\s*(\S.*?)\s*(?:\*\/|$)/.exec(l);
    if (!m || m[1].replace(/\*\/.*/, '').trim().length === 0) return;
    allowed.add(i + 1);
    // A comment on its own line covers the next line; a trailing one only its own.
    if (/^\s*(?:\/\*|\/\/|\{\/\*)/.test(l)) allowed.add(i + 2);
  });
  const fileAllowed = lines.slice(0, 5).some((l) => {
    const m = /design-allow-file:\s*(\S.*?)\s*(?:\*\/|$)/.exec(l);
    return !!m && m[1].trim().length > 0;
  });
  return { allowed, fileAllowed };
}

/** Comments replaced by spaces, newlines kept (line numbers stay right). */
function blankComments(text, kind) {
  if (kind === 'css') return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/** The fallbacks of every var(--x, fallback) in a value, nested ones included. */
function varFallbacks(value) {
  const out = [];
  const re = /var\(\s*--[\w-]+\s*,/g;
  let m;
  while ((m = re.exec(value))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < value.length && depth > 0; i++) {
      if (value[i] === '(') depth++;
      else if (value[i] === ')') depth--;
    }
    out.push(value.slice(start, i - 1));
  }
  return out;
}

/** A raw look value inside a var() fallback, without the nested var() calls. */
function rawFallback(value) {
  return varFallbacks(value).some((fb) => {
    const plain = fb.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
    return COLOR.test(plain) || NAMED_COLOR.test(plain) || NONZERO_LENGTH(plain) || DURATION.test(plain) || EASING.test(plain);
  });
}

// :has() whose subject is the document or the shell (html, :root, body, .app-shell*): every change
// below it (a badge in the nav, a row in a list) restyles the whole document. The component sets
// an attribute instead (AppShell data-nav/data-footer/data-sidebar, TabBar data-dock, showSheet
// data-sheet-open on <html>).
const SHELL_HAS = /(?:^|[\s>+~,(])(?:html|:root|body|\.app-shell[\w-]*)(?:[.#[:][^\s>+~,{]*?)?:has\(/;

/** Selectors with a :has() on the document or the shell: [{ line, rule, text }]. */
export function checkShellHas(source) {
  const text = blankComments(source, 'css');
  const findings = [];
  const sel = /([^{};]+)\{/g;
  let m;
  while ((m = sel.exec(text))) {
    const selector = m[1].trim();
    if (selector.startsWith('@')) continue;
    if (SHELL_HAS.test(` ${selector}`)) findings.push({ line: lineOf(text, m.index + m[0].indexOf(selector)), rule: 'shell :has() (set an attribute instead)', text: selector.slice(0, 120) });
  }
  return findings;
}

/** Findings in one CSS file: [{ line, rule, text }]. */
export function checkCss(source) {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const text = blankComments(source, 'css');
  const findings = checkShellHas(source).filter((f) => !allowed.has(f.line));
  const decl = /([-\w]+)\s*:\s*([^;{}]+?)\s*(?=[;}])/g;
  let m;
  while ((m = decl.exec(text))) {
    // A selector such as a:hover is followed by "{", not by ";" or "}": the lookahead skips it, and
    // so does a media or container query (its width is layout).
    const prop = m[1].toLowerCase();
    const value = m[2];
    const line = lineOf(text, m.index);
    if (allowed.has(line)) continue;
    const before = findings.length;
    const add = (rule) => findings.push({ line, rule, text: `${prop}: ${value.trim()}`.slice(0, 120) });
    const outsideVar = value.replace(/(?:var|url)\([^)]*\)/g, '');
    if (COLOR.test(value) || (COLOR_PROPS.test(prop) && NAMED_COLOR.test(outsideVar))) add('raw colour');
    if (GRADIENT.test(value) && !/^mask|^-webkit-mask/.test(prop)) add('gradient');
    if (/^-?-?(?:webkit-)?backdrop-filter$/.test(prop) && value.trim() !== 'none') add('backdrop-filter (glass only in the design module)');
    // A shadow built from tokens (inset 0 0 0 var(--ds-border-1) var(--ds-color-line)) passes; a
    // raw length or colour in it does not.
    if (/^(?:box|text)-shadow$/.test(prop) && (NONZERO_LENGTH(outsideVar) || COLOR.test(outsideVar) || NAMED_COLOR.test(outsideVar))) add('raw shadow');
    if ((SPACING_PROPS.test(prop) || SIZE_PROPS.test(prop) || TYPE_PROPS.test(prop) || RADIUS_PROPS.test(prop) || prop === 'font' || prop.startsWith('--')) && NONZERO_LENGTH(value)) add('raw length');
    if (prop === 'line-height' && /^\d*\.?\d+$/.test(value.trim()) && value.trim() !== '1' && value.trim() !== '0') add('raw line height');
    if (prop === 'font-weight' && (/^\d+$/.test(value.trim()) || WEIGHT_WORD.test(value.trim()))) add('raw font weight');
    if (prop === 'font' && /(?:^|\s)(?:bold|bolder|lighter|[1-9]00)(?=\s)/i.test(outsideVar)) add('raw font weight');
    if ((/^(?:transition|animation)(?:-duration|-delay)?$/.test(prop) || prop.startsWith('--')) && DURATION.test(value)) add('raw duration');
    if (EASING.test(outsideVar)) add('raw easing');
    if (prop === 'z-index' && /^-?\d+$/.test(value.trim()) && !['0', '-1', '1'].includes(value.trim())) add('raw z-index');
    // var(--x, white): the fallback paints whenever the token is missing.
    if (findings.length === before && rawFallback(value)) add('raw value in var() fallback');
  }
  return findings;
}

const TW_ARBITRARY = /(?<![\w-])(?:-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y|rounded(?:-[a-z]{1,2})?|text|leading|tracking|font|top|left|right|bottom|inset(?:-[xy])?|shadow|bg|border(?:-[a-z])?|ring|outline|from|via|to|z|duration|delay|ease|blur|backdrop-blur|fill|stroke|decoration))-\[(?![^\]]*(?:var\(|--))[^\]]+\]/;
const TW_PALETTE = /(?<![\w-])(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|shadow|accent|caret|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?(?:\/\d+)?\b/;
const TW_SCALE = /(?<![\w-])(?:rounded(?:-[trblse]{1,2})?-(?:xs|sm|md|lg|xl|2xl|3xl)|shadow-(?:xs|sm|md|lg|xl|2xl|inner)|backdrop-blur(?:-\w+)?|bg-gradient-to-\w+|bg-(?:linear|radial|conic)-\w*)\b/;
const STYLE_LENGTH = /\b(?:padding|margin|gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|borderRadius|fontWeight)(?:Top|Right|Bottom|Left|Inline|Block|Start|End|X|Y)?\s*:\s*(?:['"`]-?\d*\.?\d+(?:px|rem|em)?['"`]|-?[1-9]\d*(?:\.\d+)?\b)/;
// Inside style={{ … }}: every key that takes a length, and the keys that take a colour.
const STYLE_LENGTH_KEY = /^(?:(?:min|max)?(?:Width|Height)|width|height|(?:min|max)?(?:InlineSize|BlockSize)|inlineSize|blockSize|top|right|bottom|left|inset\w*|flexBasis|flex|padding\w*|margin\w*|gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|wordSpacing|textIndent|border\w*(?:Radius|Width)|borderRadius|outline(?:Width|Offset)?|border(?:Top|Right|Bottom|Left|Block|Inline)?|translate|transform|gridTemplate\w*|gridAuto\w*|strokeWidth|textUnderlineOffset)$/;
const STYLE_COLOR_KEY = /^(?:color|background(?:Color|Image)?|border(?:\w*Color)?|border(?:Top|Right|Bottom|Left|Block|Inline)?|outline(?:Color)?|fill|stroke|caretColor|accentColor|textDecorationColor|columnRuleColor)$/;
// A hex-looking literal that is a fragment or a selector, not a colour: href="#feed", to: '#add',
// querySelector('#bad').
const HEX_NOT_COLOUR = /(?:\b(?:href|to|xlinkHref|hash|id|htmlFor|target|for|anchor|fragment)\s*[=:]\s*\{?\s*|(?:querySelector(?:All)?|closest|matches|getElementById|scrollIntoView|startsWith|endsWith|includes|split)\(\s*|location\.hash\s*[=!]==?\s*|\.hash\s*=\s*)$/;

/** The style={{ … }} objects of a TSX file: [{ start, body }] (start = index of the body). */
function styleObjects(text) {
  const out = [];
  const re = /\bstyle=\{\{/g;
  let m;
  while ((m = re.exec(text))) {
    let depth = 2;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
    }
    out.push({ start, body: text.slice(start, Math.max(start, i - 2)) });
  }
  return out;
}

/** One key and its literal value inside a style object: rules it breaks. */
function styleValueRules(key, value, isString) {
  const rules = [];
  const plain = isString ? value.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '') : value;
  if (key.startsWith('--')) {
    if (isString && (NONZERO_LENGTH(plain) || DURATION.test(plain) || EASING.test(plain) || NAMED_COLOR.test(plain))) rules.push('inline style value');
    return rules;
  }
  if (STYLE_LENGTH_KEY.test(key)) {
    if (isString ? NONZERO_LENGTH(plain) : (key === 'lineHeight' ? !['0', '1'].includes(value) : parseFloat(value) !== 0 && key !== 'flex')) rules.push('inline style value');
  }
  if (key === 'zIndex' && !isString && !['0', '1', '-1'].includes(value)) rules.push('inline style value');
  if (key === 'fontWeight' && (!isString ? true : /^(?:\d+|bold|bolder|lighter)$/i.test(value.trim()))) rules.push('inline style value');
  if (/^(?:box|text)Shadow$/.test(key) && isString && (NONZERO_LENGTH(plain) || NAMED_COLOR.test(plain))) rules.push('inline style value');
  if (/^(?:transition|animation)\w*$/.test(key) && isString && (DURATION.test(plain) || EASING.test(plain))) rules.push('inline style value');
  if (STYLE_COLOR_KEY.test(key) && isString && NAMED_COLOR.test(plain)) rules.push('raw colour');
  if (isString && !rules.length && rawFallback(value)) rules.push('raw value in var() fallback');
  return rules;
}

/** Findings in one TS/TSX/JS file. */
export function checkTs(source) {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const text = blankComments(source, 'ts');
  const findings = [];
  const seen = new Set();
  const push = (line, rule, match) => {
    const key = `${line}:${rule}:${match}`;
    if (allowed.has(line) || seen.has(key)) return;
    seen.add(key);
    findings.push({ line, rule, text: match.slice(0, 120) });
  };
  text.split('\n').forEach((l, i) => {
    const line = i + 1;
    if (allowed.has(line)) return;
    const add = (rule, match) => push(line, rule, match ?? l.trim());
    for (const lit of l.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
      const body = lit[2];
      const hexOnly = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(body) && !HEX_NOT_COLOUR.test(l.slice(0, lit.index));
      const hexInCss = /[:;(,]/.test(body) && /(?:^|[\s:(,])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\w-])/i.test(body);
      if (hexOnly || hexInCss) add('raw colour', lit[0]);
    }
    const fn = /\b(?:rgba?|hsla?|oklch|oklab)\(\s*\d/.exec(l);
    if (fn) add('raw colour', fn[0]);
    if (/\bbackdropFilter\b|backdrop-filter/.test(l)) add('backdrop-filter (glass only in the design module)');
    if (GRADIENT.test(l)) add('gradient');
    const tw = TW_ARBITRARY.exec(l);
    if (tw) add('tailwind arbitrary value', tw[0]);
    const pal = TW_PALETTE.exec(l);
    if (pal && /className|class=|clsx|cn\(|cx\(|tw`/.test(l)) add('tailwind palette colour', pal[0]);
    const sc = TW_SCALE.exec(l);
    if (sc && /className|class=|clsx|cn\(|cx\(|tw`/.test(l)) add('tailwind look scale', sc[0]);
    const st = STYLE_LENGTH.exec(l);
    if (st && !/^lineHeight\s*:\s*1$/.test(st[0])) add('inline style value', st[0]);
    // el.style.width = '12px'
    const dom = /\.style\.(\w+)\s*=\s*(?:(['"`])((?:\\.|(?!\2).)*)\2|(-?\d*\.?\d+)(?![\w.]))/.exec(l);
    if (dom) for (const rule of styleValueRules(dom[1], dom[3] ?? dom[4], dom[3] !== undefined)) add(rule, dom[0]);
  });
  for (const { start, body } of styleObjects(text)) {
    const pair = /(?:(['"])(--[\w-]+|\w+)\1|(\w+))\s*:\s*(?:(['"`])((?:\\.|(?!\4).)*)\4|(-?\d*\.?\d+)(?=\s*[,}\n]|\s*$))/g;
    let m;
    while ((m = pair.exec(body))) {
      const key = m[2] ?? m[3];
      const isString = m[5] !== undefined;
      for (const rule of styleValueRules(key, isString ? m[5] : m[6], isString)) push(lineOf(text, start + m.index), rule, m[0]);
    }
  }
  findings.sort((a, b) => a.line - b.line);
  return findings;
}

// A definition is any --ds-* name outside a var(): a declaration, a style key, a setProperty.
const TOKEN_NAME = /--ds-[\w-]+/g;
const TOKEN_USE = /var\(\s*(--ds-[\w-]+)\s*\)/g;

/** The --ds-* names a source defines (every name that is not the first argument of a var()). */
export function definedTokens(source, into = new Set()) {
  for (const m of source.matchAll(TOKEN_NAME)) {
    if (/var\(\s*$/.test(source.slice(Math.max(0, m.index - 8), m.index))) continue;
    into.add(m[0]);
  }
  return into;
}

/** Uses of a --ds-* token without a fallback that `defined` does not hold: [{ line, rule, text }]. */
export function checkUndefinedTokens(source, defined, kind = 'css') {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const text = blankComments(source, kind);
  const findings = [];
  const seen = new Set();
  for (const m of text.matchAll(TOKEN_USE)) {
    const line = lineOf(text, m.index);
    if (defined.has(m[1]) || allowed.has(line) || seen.has(`${line}:${m[1]}`)) continue;
    seen.add(`${line}:${m[1]}`);
    findings.push({ line, rule: 'undefined token', text: m[0] });
  }
  return findings;
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name.startsWith('.')) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (/\.(css|tsx?|jsx?|mjs)$/.test(name) && !name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

/** Scans `dirs` under `root`; returns findings with paths relative to root. Globs (the defaults,
 *  `allow`) match the path relative to the root or to the parent of the scanned dir. */
export function scan({ root = process.cwd(), dirs = ['src'], allow = [] } = {}) {
  const globs = [...DEFAULT_ALLOW, ...allow].map(globToRegExp);
  const results = [];
  const absRoot = resolve(root);
  const defined = new Set();
  const checked = [];
  for (const d of dirs) {
    const abs = resolve(absRoot, d);
    if (!existsSync(abs)) continue;
    const app = dirname(abs);
    for (const file of walk(abs)) {
      const rel = relative(absRoot, file).split(sep).join('/');
      const inApp = relative(app, file).split(sep).join('/');
      const source = readFileSync(file, 'utf8');
      definedTokens(source, defined);
      if (globs.some((g) => g.test(rel) || g.test(inApp))) continue;
      checked.push({ rel, source, css: file.endsWith('.css') });
    }
  }
  // Undefined tokens only where the module's tokens were found among the scanned files
  const tokens = defined.has('--ds-color-text');
  for (const { rel, source, css } of checked) {
    const found = css ? checkCss(source) : checkTs(source);
    if (tokens) found.push(...checkUndefinedTokens(source, defined, css ? 'css' : 'ts'));
    found.sort((a, b) => a.line - b.line);
    for (const f of found) results.push({ file: rel, ...f });
  }
  return results;
}

/** package.json "designCheck": { "allow": [globs] } of the root and of each dir's parent. */
function packageAllow(root, dirs) {
  const allow = [];
  const places = new Set([resolve(root), ...dirs.map((d) => dirname(resolve(root, d)))]);
  for (const place of places) {
    try {
      const pkg = JSON.parse(readFileSync(join(place, 'package.json'), 'utf8'));
      if (Array.isArray(pkg.designCheck?.allow)) allow.push(...pkg.designCheck.allow);
    } catch {
      // no package.json there: defaults only
    }
  }
  return allow;
}

/** What to use instead, per rule (printed under the findings with their count). */
export const HINTS = {
  'raw colour': '--ds-color-* (text, text-muted, line, bg-fill, accent …); brand colours only in brand.css',
  'gradient': 'none in app code; the module draws its gradients (logo, AI edge, skeleton)',
  'backdrop-filter (glass only in the design module)': 'an opaque surface (--ds-color-bg-surface / -page); glass is the module\'s floating layer',
  'raw shadow': '--ds-shadow-* or a line (--ds-border-1 + --ds-color-line); boxes take the group ring',
  'raw length': '--ds-space-* (gaps, padding), --ds-type-* (font-size), --ds-radius-* (roles), --ds-size-* (own geometry)',
  'raw line height': '--ds-leading-* (none, tight, snug, or the size: --ds-leading-16)',
  'raw font weight': '--ds-weight-regular|medium|semibold|bold',
  'raw duration': '--ds-duration-* (tap, fast, release, effects, slow …)',
  'raw easing': '--ds-ease-* (standard, exit, press)',
  'raw z-index': '--ds-z-* (raised, sticky, header, nav, overlay)',
  'raw value in var() fallback': 'drop the fallback: the module defines every --ds-* token',
  'inline style value': 'a class with tokens, or a --ds-* value in the style object',
  'undefined token': 'a token the module defines (tokens.css, docs/design-language.md); the browser drops the whole declaration',
  'shell :has() (set an attribute instead)': 'a class or data-* on the page or <html>, set by the component (AppShell data-nav, TabBar data-dock, showSheet data-sheet-open)',
};
const MECHANICAL = new Set(['raw length', 'raw line height', 'raw font weight', 'raw duration', 'raw easing', 'raw z-index']);

export function main(argv, out = process.stdout) {
  const dirs = [];
  const allow = [];
  let root = process.cwd();
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir') dirs.push(argv[++i]);
    else if (a === '--allow') allow.push(argv[++i]);
    else if (a === '--root') root = resolve(argv[++i]);
    else if (a === '--json') json = true;
    else if (a === '--help' || a === '-h') {
      out.write('design-check [--root .] [--dir src]... [--allow glob]... [--json]\n');
      return 0;
    }
  }
  const scanned = dirs.length ? dirs : ['src'];
  allow.push(...packageAllow(root, scanned));
  const results = scan({ root, dirs: scanned, allow });
  if (json) out.write(`${JSON.stringify(results, null, 2)}\n`);
  else {
    for (const r of results) out.write(`${r.file}:${r.line}: ${r.rule}: ${r.text}\n`);
    if (results.length) {
      const counts = new Map();
      for (const r of results) counts.set(r.rule, (counts.get(r.rule) ?? 0) + 1);
      out.write(`design-check: ${results.length} raw look value(s); use tokens (docs/design-language.md) or mark a real exception with "design-allow: <reason>"\n`);
      for (const [rule, n] of [...counts].sort((a, b) => b[1] - a[1])) out.write(`  ${String(n).padStart(5)}  ${rule}${HINTS[rule] ? ` → ${HINTS[rule]}` : ''}\n`);
      if ([...counts.keys()].some((r) => MECHANICAL.has(r))) out.write('  Most lengths, weights, line heights, durations, easings and z-index in CSS move with: node scripts/design-codemod.mjs <css files> (dry run; --write)\n');
    } else out.write('design-check: ok\n');
  }
  return results.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
