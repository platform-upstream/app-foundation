#!/usr/bin/env node
// Design check (app-foundation registry module `design`). Registry-owned: do not edit in an
// application; `frontend-registry check` fails on any change. Run in the app's CI:
//
//   node scripts/design-check.mjs                      # scans src/
//   node scripts/design-check.mjs --dir web/src --allow 'src/legacy/**'
//   node scripts/design-check.mjs --root web --allow 'src/legacy/**'
//   node scripts/design-check.mjs --baseline design-baseline.json    # only new findings fail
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
// Usage rules: the module's ESLint and Stylelint rules that need no ESLint (a raw <input>,
// <select>, <textarea>, <button>, <dialog>, <table>, type="number", <Field type="date">, alert(),
// confirm(), prompt(), an unknown icon name, two main actions side by side, position: fixed), with
// the same ids. They only warn, so an app that syncs the module does not turn red; they fail with
// --strict, and new ones fail against a baseline that knows the rule.
//
// Baseline: --write-baseline [--baseline design-baseline.json] freezes what is there (file, rule,
// text and how often, no line numbers: moved lines change nothing; a renamed file keeps its
// entries). With --baseline <file> only findings beyond it fail; fixed ones are listed, and
// --write-baseline takes them out. On an existing file it never takes in new findings of a rule
// the file knows: to start over, delete the file. A rule that came with a later module version warns
// until the next --write-baseline. Paths in the file are relative to it, so it works from any --root.
//
// package.json "designCheck": { "allow": [globs], "baseline": "design-baseline.json", "strict": true }
// sets the same without a flag.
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
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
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

// ---------------------------------------------------------------- usage rules

/** Usage rules (ids of eslint-design.mjs and stylelint-design.mjs) this script checks without them. */
export const USAGE_RULES = ['no-raw-input', 'no-raw-select', 'no-raw-textarea', 'no-number-input', 'no-date-field', 'no-raw-button', 'no-raw-dialog', 'no-raw-table', 'icon-name', 'one-primary', 'no-alert', 'no-fixed-layer'];

/** What to use instead of <input type=…>; null reports nothing. */
export const INPUT_USE = {
  checkbox: 'CheckboxField, Row check, Row toggle or SwitchButton', radio: 'RadioGroupField, Group choice with Row option, Segment or ChoiceCards',
  range: 'Slider', search: 'Search', number: 'AmountField or NumberField', date: 'DatePicker or DateField', hidden: null, file: null, submit: 'Button type="submit"', button: 'Button',
};
const RAW_ELEMENTS = { select: 'no-raw-select', textarea: 'no-raw-textarea', button: 'no-raw-button', dialog: 'no-raw-dialog', table: 'no-raw-table' };
const FILLED = new Set(['primary', 'ink', 'tinted']);
const DIALOGS = new Set(['alert', 'confirm', 'prompt']);

const IDENT = /[\w$]/;
const JSX_KEYWORDS = new Set(['return', 'case', 'default', 'yield', 'await', 'else', 'do', 'in', 'of', 'typeof', 'void']);

/** The JSX elements ({ name, index, attrs: Map name → { index, value }, parent }) and the calls of
 *  alert, confirm and prompt in a TS/TSX source. A small scanner, no parser: it skips strings,
 *  templates, regular expressions and comments, and reads JSX text as text. */
function scanJsx(src, jsx) {
  const elements = [];
  const calls = [];
  let pos = 0;
  let depth = 0;
  let last = -1; // the last character of code before pos that is no space and no comment
  const wordAt = (end) => { let j = end; while (j >= 0 && IDENT.test(src[j])) j--; return src.slice(j + 1, end + 1); };
  const to = (needle, from, add = needle.length) => { const i = src.indexOf(needle, from); return i < 0 ? src.length : i + add; };
  const comment = () => {
    if (src[pos] !== '/') return false;
    if (src[pos + 1] === '/') { pos = to('\n', pos, 0); return true; }
    if (src[pos + 1] === '*') { pos = to('*/', pos + 2); return true; }
    return false;
  };
  const quoted = (q) => {
    for (pos++; pos < src.length && src[pos] !== '\n'; pos++) {
      if (src[pos] === '\\') pos++;
      else if (src[pos] === q) { pos++; return; }
    }
  };
  const template = () => {
    for (pos++; pos < src.length;) {
      if (src[pos] === '\\') pos += 2;
      else if (src[pos] === '`') { pos++; return; }
      else if (src[pos] === '$' && src[pos + 1] === '{') { pos += 2; code(true); } else pos++;
    }
  };
  /** A regular expression at pos (after an operator, a bracket or a keyword): skipped. */
  const regex = () => {
    const i = last;
    if (i >= 0 && !'(,=:[!&|?{};+>'.includes(src[i]) && !JSX_KEYWORDS.has(wordAt(i))) return false;
    const m = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/.exec(src.slice(pos, pos + 2000));
    if (m) pos += m[0].length;
    return !!m;
  };
  const opensJsx = () => {
    if (!jsx || !/[A-Za-z>]/.test(src[pos + 1] ?? '')) return false;
    // <T,>(…) and <T extends X>(…) are type parameters
    if (/^<[A-Za-z]\w*(?:\s*,|\s+extends\b|>\(\w*\s*[:,)])/.test(src.slice(pos, pos + 80))) return false;
    const i = last;
    if (i < 0) return true;
    if (src[i] === ')' || src[i] === ']') return false;
    return !IDENT.test(src[i]) || JSX_KEYWORDS.has(wordAt(i));
  };
  const word = () => {
    const start = pos;
    while (pos < src.length && IDENT.test(src[pos])) pos++;
    const name = src.slice(start, pos);
    if (!DIALOGS.has(name) || !/^\s*\(/.test(src.slice(pos, pos + 40))) return;
    const lead = src.slice(Math.max(0, start - 60), start);
    const own = /(?:^|[^\w$.])(?:window|globalThis)\s*\.\s*$/.test(lead);
    if (!own && (/[\w$.]\s*\.\s*$|\.$/.test(lead) || /\bfunction\s*$/.test(lead))) return;
    calls.push({ name, index: start, global: own });
  };
  function code(untilBrace) {
    let braces = 0;
    last = pos - 1;
    while (pos < src.length) {
      const c = src[pos];
      if (comment()) continue;
      if (/\s/.test(c)) { pos++; continue; }
      if (c === "'" || c === '"') quoted(c);
      else if (c === '`') template();
      else if (c === '{') { braces++; pos++; } else if (c === '}') {
        pos++;
        if (braces === 0 && untilBrace) return;
        braces--;
      } else if (c === '<' && depth < 400 && opensJsx()) element(-1);
      else if (IDENT.test(c)) word();
      else if (c !== '/' || !regex()) pos++;
      last = pos - 1;
    }
  }
  /** The type arguments after an element's name (<Table<Booking> label=…>): skipped. */
  function typeArguments() {
    for (let i = pos, open = 0; i < src.length; i++) {
      if (src[i] === '<') open++;
      else if (src[i] === '>' && src[i - 1] !== '=' && --open === 0) { pos = i + 1; return; }
    }
  }
  function element(parent) {
    depth++;
    const el = { index: pos, parent, attrs: new Map(), name: /^[\w$.:-]*/.exec(src.slice(pos + 1, pos + 200))[0] };
    const self = elements.push(el) - 1;
    pos += 1 + el.name.length;
    if (src[pos] === '<') typeArguments();
    while (pos < src.length) {
      const c = src[pos];
      if (comment()) continue;
      if (c === '/' && src[pos + 1] === '>') { pos += 2; break; }
      if (c === '>') { pos++; children(self); break; }
      if (c === '{') { pos++; code(true); continue; }
      const m = /^[A-Za-z_$][\w$:-]*/.exec(src.slice(pos, pos + 200));
      if (!m) { pos++; continue; }
      const a = { index: pos, value: undefined };
      pos += m[0].length;
      const eq = /^\s*=\s*/.exec(src.slice(pos, pos + 200));
      if (eq) {
        pos += eq[0].length;
        const q = src[pos];
        if (q === '"' || q === "'") { const end = to(q, pos + 1); a.value = src.slice(pos + 1, end - 1); pos = end; } else if (q === '{') {
          const start = ++pos;
          code(true);
          a.value = /^\s*(['"`])((?:\\.|(?!\1)[^\\$])*)\1\s*$/.exec(src.slice(start, pos - 1))?.[2];
        } else if (q === '<') element(-1);
      }
      el.attrs.set(m[0], a);
    }
    depth--;
  }
  function children(self) {
    while (pos < src.length) {
      const c = src[pos];
      if (c === '<' && src[pos + 1] === '/') { pos = to('>', pos); return; }
      if (c === '<' && depth < 400 && /[A-Za-z>]/.test(src[pos + 1] ?? '')) element(self);
      else if (c === '{') { pos++; code(true); } else pos++;
    }
  }
  while (pos < src.length) code(false);
  return { elements, calls };
}

/** Names a file imports from the design module (foundation/Design*), as it calls them. */
function moduleImports(source) {
  const names = new Set();
  for (const m of source.matchAll(/\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"][^'"]*foundation\/Design\w*(?:\.[jt]sx?)?['"]/g)) {
    for (const part of m[1].split(',')) { const name = part.trim().split(/\s+as\s+/).pop(); if (name) names.add(name); }
  }
  return names;
}

/** Usage findings in one TS/TSX source: [{ line, rule, text }]. `icons`: the valid icon names (a
 *  Set; without it icon names are not checked), `jsx`: false for a .ts file. */
export function checkUsage(source, { icons = null, jsx = true } = {}) {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const { elements, calls } = scanJsx(source, jsx);
  const findings = [];
  const add = (index, rule, text) => { const line = lineOf(source, index); if (!allowed.has(line)) findings.push({ line, rule, text }); };
  const imported = moduleImports(source);
  const filledIn = new Map();
  for (const el of elements) {
    const name = el.name.split('.').pop();
    const type = el.attrs.get('type')?.value?.toLowerCase();
    if (name === 'input' && type !== 'number' && INPUT_USE[type ?? 'text'] !== null) add(el.index, 'no-raw-input', `<input type="${type ?? 'text'}">`);
    if (Object.hasOwn(RAW_ELEMENTS, name)) add(el.index, RAW_ELEMENTS[name], `<${name}>`);
    if (type === 'number') add(el.attrs.get('type').index, 'no-number-input', `<${name} type="number">`);
    if (name === 'Field' && (type === 'date' || type === 'datetime-local')) add(el.attrs.get('type').index, 'no-date-field', `<Field type="${type}">`);
    const icon = imported.has(name) ? el.attrs.get(name === 'Icon' ? 'name' : 'icon') : undefined;
    // A glyph the element brings itself (Icon extra, IconChip extraIcons) is known to the app
    if (icons && !el.attrs.has('extra') && !el.attrs.has('extraIcons') && icon?.value !== undefined && !icons.has(icon.value)) add(icon.index, 'icon-name', `"${icon.value}"`);
    const variant = el.attrs.get('variant')?.value;
    if ((name === 'Button' || name === 'ButtonLink') && FILLED.has(variant) && el.parent >= 0 && elements[el.parent].name !== '') {
      if (filledIn.has(el.parent)) add(el.index, 'one-primary', `<${name} variant="${variant}">`);
      filledIn.set(el.parent, true);
    }
  }
  if (calls.length) {
    const text = blankComments(source, 'ts');
    for (const c of calls) {
      // The file's own confirm: imported, declared, a parameter or a method, not the browser's
      const own = new RegExp(`\\b(?:function|const|let|var)\\s+${c.name}\\b|\\bimport\\b[^;'"]*\\b${c.name}\\b[^;'"]*\\bfrom\\b|[{,(]\\s*(?:\\w+\\s*:\\s*)?${c.name}\\s*(?:[,}=?)]|:\\s*\\()|(?:[{;,]|^)\\s*(?:async\\s+)?${c.name}\\s*\\([^()]*\\)\\s*(?::[^;{]*)?\\{`, 'm');
      if (c.global || !own.test(text)) add(c.index, 'no-alert', `${c.name}()`);
    }
  }
  return findings.sort((a, b) => a.line - b.line);
}

/** position: fixed in app CSS: [{ line, rule, text }]. */
export function checkFixedLayer(source) {
  const { allowed, fileAllowed } = allowedLines(source);
  if (fileAllowed) return [];
  const text = blankComments(source, 'css');
  return [...text.matchAll(/(?<![\w-])position\s*:\s*fixed\b/g)].map((m) => ({ line: lineOf(text, m.index), rule: 'no-fixed-layer', text: 'position: fixed' })).filter((f) => !allowed.has(f.line));
}

/** The icon names of the module's design-icons.ts and those the app registers itself; null (names are
 *  not checked) without that file or when registerIcons gets something else than an object literal. */
function iconNames(files) {
  const own = files.find((f) => /(?:^|\/)foundation\/design-icons\.ts$/.test(f.rel));
  const block = own && /export const ICONS = \{([\s\S]*?)\n\} as const;/.exec(own.source);
  if (!block) return null;
  const names = new Set([...block[1].matchAll(/^\s{2}(\w+):/gm)].map((m) => m[1]));
  for (const f of files) {
    if (/(?:^|\/)foundation\//.test(f.rel)) continue;
    for (const m of f.source.matchAll(/\bregisterIcons\(\s*(\{([^}]*)\})?/g)) {
      if (!m[1]) return null;
      for (const k of m[2].matchAll(/(?:^|,|\n)\s*(['"]?)([\w-]+)\1\s*:/g)) names.add(k[2]);
    }
  }
  return names;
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

/** Scans `dirs` under `root`; returns findings with paths relative to root and a level: "error" for a
 *  raw look value, "warn" for a usage rule. Globs (the defaults,
 *  `allow`) match the path relative to the root or to the parent of the scanned dir. */
export function scan({ root = process.cwd(), dirs = ['src'], allow = [] } = {}) {
  const globs = [...DEFAULT_ALLOW, ...allow].map(globToRegExp);
  const results = [];
  const absRoot = resolve(root);
  const defined = new Set();
  const checked = [];
  const all = [];
  for (const d of dirs) {
    const abs = resolve(absRoot, d);
    if (!existsSync(abs)) continue;
    const app = dirname(abs);
    for (const file of walk(abs)) {
      const rel = relative(absRoot, file).split(sep).join('/');
      const inApp = relative(app, file).split(sep).join('/');
      const source = readFileSync(file, 'utf8');
      definedTokens(source, defined);
      all.push({ rel: inApp, source });
      if (globs.some((g) => g.test(rel) || g.test(inApp))) continue;
      checked.push({ rel, source, css: file.endsWith('.css'), jsx: !/\.(?:ts|mjs)$/.test(file) });
    }
  }
  // Undefined tokens only where the module's tokens were found among the scanned files
  const tokens = defined.has('--ds-color-text');
  const icons = iconNames(all);
  for (const { rel, source, css, jsx } of checked) {
    const found = css ? checkCss(source) : checkTs(source);
    if (tokens) found.push(...checkUndefinedTokens(source, defined, css ? 'css' : 'ts'));
    for (const f of found) f.level = 'error';
    for (const f of css ? checkFixedLayer(source) : checkUsage(source, { icons, jsx })) found.push({ ...f, level: 'warn' });
    found.sort((a, b) => a.line - b.line);
    for (const f of found) results.push({ file: rel, ...f });
  }
  return results;
}

// ---------------------------------------------------------------- baseline

/** Every finding as { rules, findings: { file: { rule: { text: count } } } }, keys sorted. */
function baselineOf(findings, rules) {
  const files = {};
  for (const f of [...findings].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : a.text < b.text ? -1 : a.text > b.text ? 1 : 0))) {
    const texts = ((files[f.key] ??= {})[f.rule] ??= {});
    texts[f.text] = (texts[f.text] ?? 0) + (f.count ?? 1);
  }
  return {
    $comment: 'design-check: findings from before this file; only new ones fail. Shrink it with node scripts/design-check.mjs --write-baseline, never add by hand.',
    version: 1, rules: [...rules].sort(), findings: files,
  };
}

/** Compares findings ({ key, rule, text, line … }; key: the path relative to the baseline) with a
 *  baseline by file, rule, text and count, never by line. Returns `fresh` (beyond the baseline; one
 *  entry per file, rule and text with `extra`, `known` and all `lines`), `kept` and `fixed` (in the
 *  baseline, no longer there). A file that is `gone` hands its entries to a file new to the baseline (a rename). */
export function compareBaseline(findings, baseline, gone = () => false) {
  const id = (...parts) => JSON.stringify(parts);
  const left = new Map();
  for (const [key, rules] of Object.entries(baseline.findings ?? {})) {
    for (const [rule, texts] of Object.entries(rules)) for (const [text, count] of Object.entries(texts)) left.set(id(key, rule, text), { key, rule, text, count });
  }
  const groups = new Map();
  for (const f of findings) { const k = id(f.key, f.rule, f.text); groups.set(k, [...(groups.get(k) ?? []), f]); }
  const kept = [];
  const open = [];
  const take = (entry, n) => { const used = Math.min(entry?.count ?? 0, n); if (entry) entry.count -= used; return used; };
  for (const [k, list] of groups) {
    const known = take(left.get(k), list.length);
    if (known) kept.push({ ...list[0], count: known });
    if (known < list.length) open.push({ list, known });
  }
  const moved = new Map();
  for (const e of left.values()) if (e.count && gone(e.key)) { const k = id(e.rule, e.text); moved.set(k, [...(moved.get(k) ?? []), e]); }
  const fresh = [];
  for (const { list, known } of open) {
    let from = 0;
    // Only a file the baseline does not know can be the new name of a gone one
    if (!Object.hasOwn(baseline.findings ?? {}, list[0].key)) for (const e of moved.get(id(list[0].rule, list[0].text)) ?? []) from += take(e, list.length - known - from);
    if (from) kept.push({ ...list[0], count: from });
    const extra = list.length - known - from;
    if (extra) fresh.push({ ...list.at(-1), extra, known: known + from, lines: list.map((f) => f.line) });
  }
  return { fresh, kept, fixed: [...left.values()].filter((e) => e.count) };
}

/** package.json "designCheck" of the root and of each dir's parent: allow globs, baseline, strict. */
function packageConfig(root, dirs) {
  const config = { allow: [], baseline: null, strict: false };
  const places = new Set([resolve(root), ...dirs.map((d) => dirname(resolve(root, d)))]);
  for (const place of places) {
    try {
      const own = JSON.parse(readFileSync(join(place, 'package.json'), 'utf8')).designCheck;
      if (Array.isArray(own?.allow)) config.allow.push(...own.allow);
      if (typeof own?.baseline === 'string') config.baseline ??= resolve(place, own.baseline);
      if (own?.strict === true) config.strict = true;
    } catch {
      // no package.json there: defaults only
    }
  }
  return config;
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
  'tailwind arbitrary value': 'a class of the app\'s CSS that reads a token',
  'tailwind palette colour': '--ds-color-* in the app\'s CSS',
  'tailwind look scale': '--ds-radius-* and --ds-shadow-* in the app\'s CSS',
  'no-raw-input': 'Field, NumberField, AmountField, Search, Slider, SwitchButton, Row check/toggle; CheckboxField, RadioGroupField, DatePicker (DesignForm.js)',
  'no-raw-select': 'Select, or SelectField + ListSheet',
  'no-raw-textarea': 'TextArea',
  'no-number-input': 'NumberField or AmountField (type="number" loses the decimal comma on a German iPhone)',
  'no-date-field': 'DatePicker, DateField or DateRangePicker (DesignForm.js)',
  'no-raw-button': 'Button, IconButton, TextAction or SwitchButton',
  'no-raw-dialog': 'Sheet, ListSheet or Lightbox',
  'no-raw-table': 'Table',
  'icon-name': 'a name of design-icons.ts, or registerIcons for an own glyph',
  'one-primary': 'one filled button per region; secondary, quiet or text for the others',
  'no-alert': 'confirmSheet() to ask back, toast() to report, a Sheet with a Field for a prompt',
  'no-fixed-layer': 'Sheet, or a body portal with --ds-z-overlay',
  'shell :has() (set an attribute instead)': 'a class or data-* on the page or <html>, set by the component (AppShell data-nav, TabBar data-dock, showSheet data-sheet-open)',
};
const MECHANICAL = new Set(['raw length', 'raw line height', 'raw font weight', 'raw duration', 'raw easing', 'raw z-index']);

/** Findings per rule, most first, with the rule's hint. */
function ruleCounts(findings) {
  const counts = new Map();
  for (const f of findings) counts.set(f.rule, (counts.get(f.rule) ?? 0) + (f.extra ?? 1));
  return [...counts].sort((a, b) => b[1] - a[1]).map(([rule, n]) => ({ rule, line: `  ${String(n).padStart(5)}  ${rule}${HINTS[rule] ? ` → ${HINTS[rule]}` : ''}\n` }));
}
const total = (list) => list.reduce((n, f) => n + (f.extra ?? f.count ?? 1), 0);
const isUsage = (rule) => USAGE_RULES.includes(rule);

export function main(argv, out = process.stdout) {
  const dirs = [];
  const allow = [];
  let root = process.cwd();
  let json = false;
  let strict = false;
  let write = false;
  let file = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir') dirs.push(argv[++i]);
    else if (a === '--allow') allow.push(argv[++i]);
    else if (a === '--root') root = resolve(argv[++i]);
    else if (a === '--json') json = true;
    else if (a === '--strict') strict = true;
    else if (a === '--write-baseline') write = true;
    else if (a === '--baseline') {
      if (!argv[i + 1] || argv[i + 1].startsWith('--')) { out.write('design-check: --baseline needs a file\n'); return 2; }
      file = resolve(argv[++i]);
    } else if (a === '--help' || a === '-h') {
      out.write('design-check [--root .] [--dir src]... [--allow glob]... [--baseline file] [--write-baseline] [--strict] [--json]\n');
      return 0;
    }
  }
  const scanned = dirs.length ? dirs : ['src'];
  const config = packageConfig(root, scanned);
  allow.push(...config.allow);
  strict ||= config.strict;
  file ??= config.baseline ?? (write ? join(resolve(root), 'design-baseline.json') : null);

  const place = file ? dirname(file) : resolve(root);
  const keyOf = (path) => relative(place, path).split(sep).join('/');
  const results = scan({ root, dirs: scanned, allow }).map((f) => ({ ...f, ...(strict ? { level: 'error' } : {}) }));
  let failing = results.filter((f) => f.level === 'error');
  let warnings = results.filter((f) => f.level === 'warn');
  let fixed = [];
  let kept = [];
  const notes = [];
  if (file) {
    let baseline = { findings: {}, rules: [] };
    const exists = existsSync(file);
    if (exists) {
      try { baseline = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { out.write(`design-check: ${keyOf(file)} is no JSON: ${e.message}\n`); return 2; }
      if (baseline.version !== 1 || typeof baseline.findings !== 'object') { out.write(`design-check: ${keyOf(file)} is no baseline of this script (version 1)\n`); return 2; }
    } else if (!write) {
      out.write(`design-check: baseline ${relative(process.cwd(), file)} not found; create it with --write-baseline\n`);
      return 2;
    }
    const keyed = results.map((f) => ({ ...f, key: keyOf(join(resolve(root), f.file)) }));
    // Only what this run scanned can be fixed: entries of other directories stay as they are
    const scopes = scanned.map((d) => keyOf(resolve(root, d)));
    const inScope = (key) => scopes.some((s) => s === '' || key.startsWith(`${s}/`));
    const inside = {};
    const outside = [];
    for (const [key, rules] of Object.entries(baseline.findings)) {
      if (inScope(key)) inside[key] = rules;
      else for (const [rule, texts] of Object.entries(rules)) for (const [text, count] of Object.entries(texts)) outside.push({ key, rule, text, count });
    }
    const compared = compareBaseline(keyed, { findings: inside }, (key) => !existsSync(join(place, key)));
    const knows = new Set(baseline.rules ?? []);
    ({ fixed, kept } = compared);
    failing = compared.fresh.filter((f) => strict || knows.has(f.rule));
    warnings = compared.fresh.filter((f) => !failing.includes(f));
    if (write) {
      const added = keyed.filter((f) => !knows.has(f.rule));
      const next = baselineOf([...outside, ...kept.filter((f) => knows.has(f.rule)), ...added], Object.keys(HINTS));
      writeFileSync(file, `${JSON.stringify(next, null, 1)}\n`);
      notes.push(`design-check: wrote ${relative(process.cwd(), file)}: ${total([...kept.filter((f) => knows.has(f.rule)), ...added])} finding(s)${fixed.length ? `, ${total(fixed)} fixed one(s) taken out` : ''}\n`);
      if (failing.length && exists) notes.push('  New findings are not taken in: fix them or mark them with "design-allow: <reason>".\n');
      fixed = [];
      warnings = [];
      if (!exists) failing = [];
    }
  }

  if (json) {
    out.write(`${JSON.stringify([...failing.map((f) => ({ ...f, level: 'error' })), ...warnings.map((f) => ({ ...f, level: 'warn' }))].map(({ key, ...f }) => f), null, 2)}\n`);
    return failing.length ? 1 : 0;
  }
  for (const n of notes) out.write(n);
  for (const r of failing) {
    const again = r.known ? ` (${r.known + r.extra} here on lines ${r.lines.join(', ')}; ${r.known} in the baseline)` : r.extra > 1 ? ` (lines ${r.lines.join(', ')})` : '';
    out.write(`${r.file}:${r.line}: ${r.rule}: ${r.text}${again}\n`);
  }
  if (failing.length) {
    const usage = failing.some((f) => isUsage(f.rule));
    const what = usage ? 'finding(s)' : 'raw look value(s)';
    out.write(`design-check: ${total(failing)} ${file ? 'new ' : ''}${what}; use ${usage ? 'the module\'s components and tokens' : 'tokens'} (docs/design-language.md) or mark a real exception with "design-allow: <reason>"\n`);
    const counts = ruleCounts(failing);
    for (const c of counts) out.write(c.line);
    if (counts.some((c) => MECHANICAL.has(c.rule))) out.write('  Most lengths, weights, line heights, durations, easings and z-index in CSS move with: node scripts/design-codemod.mjs <css files> (dry run; --write)\n');
  } else out.write(`design-check: ok${kept.length ? ` (${total(kept)} finding(s) in the baseline)` : ''}\n`);
  if (fixed.length) {
    out.write(`design-check: ${total(fixed)} finding(s) of the baseline are fixed; take them out with --write-baseline:\n`);
    for (const f of fixed.slice(0, 20)) out.write(`  ${f.key}: ${f.rule}: ${f.text}${f.count > 1 ? ` (${f.count} times)` : ''}\n`);
    if (fixed.length > 20) out.write(`  … and ${fixed.length - 20} more\n`);
  }
  if (warnings.length) {
    out.write(`design-check: ${total(warnings)} warning(s), they do not fail ${file ? '(rules newer than the baseline: --write-baseline takes them in)' : '(--strict or a baseline makes new ones fail)'}:\n`);
    for (const c of ruleCounts(warnings)) {
      const at = warnings.filter((f) => f.rule === c.rule);
      out.write(`${c.line}         ${at.slice(0, 3).map((f) => `${f.file}:${f.line}`).join(', ')}${at.length > 3 ? ' …' : ''}\n`);
    }
  }
  return failing.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
