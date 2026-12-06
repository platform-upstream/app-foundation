#!/usr/bin/env node
// Design check (app-foundation registry module `design`). Registry-owned: do not edit in an
// application; `frontend-registry check` fails on any change. Run in the app's CI:
//
//   node scripts/design-check.mjs            # scans src/
//   node scripts/design-check.mjs --dir web/src --allow 'src/legacy/**'
//
// Fails (exit 1) on raw look values in app code outside the token files: colours, lengths for
// spacing, radii and type, font weights, line heights, shadows, durations, z-index, backdrop
// filters and gradients in CSS; hex/rgb colours, inline style lengths, backdropFilter, gradients
// and Tailwind arbitrary or palette values in TS/TSX. The app reads tokens (var(--ds-*)) instead.
//
// Allowed without a mark: src/foundation/** (registry modules) and the brand file(s) src/brand.css,
// src/brand/** (the app's --brand-* values and component-token overrides). Narrow exceptions:
//   a line comment with  design-allow: <reason>  on the line or the line before
//   a file comment with  design-allow-file: <reason>  in its first five lines (drawn artwork,
//   a print page, a camera layer)
//   --allow <glob> (repeatable) or package.json "designCheck": { "allow": [globs] }
// A reason is required; an empty one does not count.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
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
const SPACING_PROPS = /^(?:margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left|scroll-margin|scroll-padding)(?:-[\w-]+)?$/;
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

/** Findings in one CSS file: [{ line, rule, text }]. */
export function checkCss(source) {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const text = blankComments(source, 'css');
  const findings = [];
  const decl = /([-\w]+)\s*:\s*([^;{}]+?)\s*(?=[;}])/g;
  let m;
  while ((m = decl.exec(text))) {
    // A selector such as a:hover is followed by "{", not by ";" or "}": the lookahead skips it.
    const prop = m[1].toLowerCase();
    const value = m[2];
    const line = lineOf(text, m.index);
    if (allowed.has(line)) continue;
    const add = (rule) => findings.push({ line, rule, text: `${prop}: ${value.trim()}`.slice(0, 120) });
    if (COLOR.test(value) || (COLOR_PROPS.test(prop) && NAMED_COLOR.test(value.replace(/(?:var|url)\([^)]*\)/g, '')))) add('raw colour');
    if (GRADIENT.test(value) && !/^mask|^-webkit-mask/.test(prop)) add('gradient');
    if (/^-?-?(?:webkit-)?backdrop-filter$/.test(prop) && value.trim() !== 'none') add('backdrop-filter (glass only in the design module)');
    if (/^(?:box|text)-shadow$/.test(prop) && !/^(?:none|var\([^)]*\))$/.test(value.trim()) && !/^var\(/.test(value.trim())) add('raw shadow');
    if ((SPACING_PROPS.test(prop) || TYPE_PROPS.test(prop) || RADIUS_PROPS.test(prop) || prop === 'font' || prop.startsWith('--')) && NONZERO_LENGTH(value)) add('raw length');
    if (prop === 'line-height' && /^\d*\.?\d+$/.test(value.trim()) && value.trim() !== '1' && value.trim() !== '0') add('raw line height');
    if (prop === 'font-weight' && /^\d+$/.test(value.trim())) add('raw font weight');
    if ((/^(?:transition|animation)(?:-duration|-delay)?$/.test(prop) || prop.startsWith('--')) && DURATION.test(value)) add('raw duration');
    if (prop === 'z-index' && /^-?\d+$/.test(value.trim()) && !['0', '-1', '1'].includes(value.trim())) add('raw z-index');
  }
  return findings;
}

const TW_ARBITRARY = /\b(?:-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y|rounded(?:-[a-z]{1,2})?|text|leading|tracking|font|top|left|right|bottom|inset(?:-[xy])?|shadow|bg|border(?:-[a-z])?|ring|outline|from|via|to|z|duration|delay|ease|blur|backdrop-blur|fill|stroke|decoration))-\[(?![^\]]*(?:var\(|--))[^\]]+\]/;
const TW_PALETTE = /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|shadow|accent|caret|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?(?:\/\d+)?\b/;
const TW_SCALE = /\b(?:rounded(?:-[trblse]{1,2})?-(?:xs|sm|md|lg|xl|2xl|3xl)|shadow-(?:xs|sm|md|lg|xl|2xl|inner)|backdrop-blur(?:-\w+)?|bg-gradient-to-\w+|bg-(?:linear|radial|conic)-\w*)\b/;
const STYLE_LENGTH = /\b(?:padding|margin|gap|rowGap|columnGap|fontSize|lineHeight|letterSpacing|borderRadius|fontWeight)(?:Top|Right|Bottom|Left|Inline|Block|Start|End|X|Y)?\s*:\s*(?:['"`]-?\d*\.?\d+(?:px|rem|em)?['"`]|-?[1-9]\d*(?:\.\d+)?\b)/;

/** Findings in one TS/TSX/JS file. */
export function checkTs(source) {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const text = blankComments(source, 'ts');
  const findings = [];
  text.split('\n').forEach((l, i) => {
    const line = i + 1;
    if (allowed.has(line)) return;
    const add = (rule, match) => findings.push({ line, rule, text: (match ?? l.trim()).slice(0, 120) });
    for (const lit of l.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
      const body = lit[2];
      const hexOnly = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(body);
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
    if (st) add('inline style value', st[0]);
  });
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

/** Scans `dirs` under `root`; returns findings with paths relative to root. */
export function scan({ root = process.cwd(), dirs = ['src'], allow = [] } = {}) {
  const globs = [...DEFAULT_ALLOW, ...allow].map(globToRegExp);
  const results = [];
  for (const d of dirs) {
    const abs = join(root, d);
    if (!existsSync(abs)) continue;
    for (const file of walk(abs)) {
      const rel = relative(root, file).split(sep).join('/');
      if (globs.some((g) => g.test(rel))) continue;
      const source = readFileSync(file, 'utf8');
      const found = file.endsWith('.css') ? checkCss(source) : checkTs(source);
      for (const f of found) results.push({ file: rel, ...f });
    }
  }
  return results;
}

function main(argv) {
  const dirs = [];
  const allow = [];
  let root = process.cwd();
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir') dirs.push(argv[++i]);
    else if (a === '--allow') allow.push(argv[++i]);
    else if (a === '--root') root = argv[++i];
    else if (a === '--json') json = true;
    else if (a === '--help' || a === '-h') {
      process.stdout.write('design-check [--dir src]... [--allow glob]... [--root .] [--json]\n');
      return 0;
    }
  }
  try {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    if (Array.isArray(pkg.designCheck?.allow)) allow.push(...pkg.designCheck.allow);
  } catch {
    // no package.json: defaults only
  }
  const results = scan({ root, dirs: dirs.length ? dirs : ['src'], allow });
  if (json) process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
  else {
    for (const r of results) process.stdout.write(`${r.file}:${r.line}: ${r.rule}: ${r.text}\n`);
    process.stdout.write(results.length ? `design-check: ${results.length} raw look value(s); use tokens (docs/design-language.md) or mark a real exception with "design-allow: <reason>"\n` : 'design-check: ok\n');
  }
  return results.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
