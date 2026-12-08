// Module `design`, scripts/design-check.mjs: what counts as a raw look value in app code (sizes,
// borders, transforms, easing, weights, var() fallbacks, inline styles), what does not (fragment
// links, shadows built from tokens, media queries) and how --root and --dir resolve the allow
// globs. The basics are in design_test.mjs. Started by TestFrontendModuleLogic.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { source } from './ts.mjs';

const { checkCss, checkTs, checkShellHas, checkUndefinedTokens, definedTokens, scan, main } = await import(pathToFileURL(resolve(source('design/design-check.mjs'))).href);
const rules = (found) => found.map((f) => f.rule);

// CSS: sizes, borders, outlines, transforms are lengths too.
assert.deepEqual(rules(checkCss(`.a {
  width: 37px;
  height: 120px;
  min-width: 2rem;
  max-height: 40px;
  flex-basis: 120px;
  grid-template-columns: 120px 1fr;
  border: 2px solid var(--ds-color-line);
  outline-offset: 3px;
  transform: translateY(4px);
  inline-size: calc(100% - 24px);
}`)), Array(10).fill('raw length'));
assert.deepEqual(checkCss(`.a { width: 100%; height: 100dvh; max-width: var(--ds-content-max); border: var(--ds-border-hair) solid var(--ds-color-line); transform: translateY(calc(-1 * var(--ds-space-4))); flex: 1 1 0; outline: none; grid-template-columns: repeat(2, minmax(0, 1fr)); }`), [], 'tokens, percentages, viewport units and zero pass');

// Easing curves, word weights and the font shorthand.
assert.deepEqual(rules(checkCss(`.a { transition-timing-function: cubic-bezier(.2,.8,.2,1); }
.b { transition: opacity var(--ds-duration-fast) steps(4); }
.c { animation-timing-function: linear(0, 1); }
.d { font-weight: bold; }
.e { font-weight: lighter; }
.f { font: bold var(--ds-type-16) / 1 var(--ds-font); }`)), ['raw easing', 'raw easing', 'raw easing', 'raw font weight', 'raw font weight', 'raw font weight']);
assert.deepEqual(checkCss(`.a { transition: opacity var(--ds-duration-fast) var(--ds-ease-standard); font-weight: var(--ds-weight-semibold); animation-timing-function: linear; }`), []);

// var() fallbacks: a raw value there paints whenever the token is missing.
assert.deepEqual(rules(checkCss(`.a { background: var(--x, white); }
.b { color: var(--x, var(--y, rebeccapurple)); }
.c { transition-duration: var(--x, 200ms); }
.d { padding: var(--x, 12px); }`)), ['raw value in var() fallback', 'raw value in var() fallback', 'raw duration', 'raw length'], 'a property with its own rule reports that rule');
assert.deepEqual(checkCss(`.a { padding: var(--ds-safe-top, 0px); color: var(--x, var(--ds-color-text)); background: var(--x, transparent); }`), [], 'zero, another token, transparent');

// Shadows: from tokens pass, a raw length or colour in them does not.
assert.deepEqual(checkCss(`.a { box-shadow: inset 0 0 0 var(--ds-border-1) var(--ds-color-line); }
.b { box-shadow: 0 calc(-1 * var(--ds-border-hair)) 0 var(--ds-color-line), var(--ds-shadow-md); }
.c { box-shadow: none; }`), []);
assert.deepEqual(rules(checkCss(`.a { box-shadow: 0 1px 2px var(--ds-color-line); }
.b { box-shadow: inset 0 0 0 var(--ds-border-1) black; }`)), ['raw shadow', 'raw colour', 'raw shadow']);

// Media and container queries are layout: their widths pass.
assert.deepEqual(checkCss(`@media (min-width: 900px) { .a { gap: var(--ds-space-8); } }
@container (min-width: 600px) and (max-width: 1200px) { .b { color: var(--ds-color-text); } }`), []);

// TSX: hex-looking fragments are not colours.
assert.deepEqual(checkTs(`export const A = () => <><a href="#feed">Feed</a><a href={'#add'}>Add</a><Link to="#bad" /></>;
const el = document.querySelector('#fade');
if (location.hash === '#cafe') go();`), []);
assert.deepEqual(rules(checkTs(`const accent = '#feed00';\nconst c = { color: '#add' };`)), ['raw colour', 'raw colour'], 'a colour named like a word is still a colour');

// TSX: inline styles beyond spacing.
assert.deepEqual(checkTs(`export const A = () => <div style={{ width: 37, height: '120px', zIndex: 50, boxShadow: '0 1px 2px black', color: 'red', transition: 'all 200ms' }} />;`).map((f) => `${f.rule}: ${f.text}`),
  ["inline style value: width: 37", "inline style value: height: '120px'", 'inline style value: zIndex: 50', "inline style value: boxShadow: '0 1px 2px black'", "raw colour: color: 'red'", "inline style value: transition: 'all 200ms'"]);
assert.deepEqual(rules(checkTs(`const b = <div style={{ padding: 12 }} />;`)), ['inline style value'], 'the spacing rule and the style object report once');
{
  const multi = checkTs(`export const A = () => (
  <div
    style={{
      width: 37,
      zIndex: 50,
      fontWeight: 'bold',
      transition: 'opacity var(--ds-duration-fast) cubic-bezier(0, 0, 1, 1)',
      color: 'var(--x, tomato)',
      '--ring': '3px',
    }}
  />
);`);
  assert.deepEqual(multi.map((f) => `${f.line}:${f.rule}`), ['4:inline style value', '5:inline style value', '6:inline style value', '7:inline style value', '8:raw value in var() fallback', '9:inline style value']);
}
assert.deepEqual(checkTs(`export const A = ({ size, r }) => <div style={{ width: size, height: size, top: r.bottom + 8, zIndex: 1, flex: 1, lineHeight: 1, '--ds-progress': 0.4, color: 'var(--ds-color-text)', background: 'transparent', transition: 'none' }} />;`), [], 'variables, tokens and neutral values pass');
assert.deepEqual(rules(checkTs(`el.style.width = '12px';\nel.style.zIndex = 50;\nel.style.color = 'red';\nel.style.width = \`\${w}px\`;`)), ['inline style value', 'inline style value', 'raw colour']);
// Geometry outside a style object is logic, not look.
assert.deepEqual(checkTs(`const rect = { top: 152, left: 104, width: 240, height: 200 };`), []);

// --root and --dir: the default globs match relative to the parent of the scanned dir, so a
// repository root with the app under web/ skips web/src/foundation and web/src/brand.css.
const root = mkdtempSync(join(tmpdir(), 'design-check-root-'));
try {
  const app = join(root, 'web');
  mkdirSync(join(app, 'src/foundation'), { recursive: true });
  mkdirSync(join(app, 'src/legacy'), { recursive: true });
  writeFileSync(join(app, 'src/foundation/ok.css'), '.x { color: #fff; width: 3px; }');
  writeFileSync(join(app, 'src/brand.css'), ':root { --brand-core: #d9381e; }');
  writeFileSync(join(app, 'src/legacy/old.css'), '.old { color: #123456; }');
  writeFileSync(join(app, 'src/app.css'), '.bad { width: 6px; }');
  writeFileSync(join(app, 'package.json'), JSON.stringify({ designCheck: { allow: ['src/legacy/**'] } }));

  const fromRepo = scan({ root, dirs: ['web/src'], allow: ['src/legacy/**'] });
  assert.deepEqual(fromRepo.map((f) => `${f.file}:${f.rule}`), ['web/src/app.css:raw length'], '--dir web/src from the repository root');
  const fromApp = scan({ root: app });
  assert.deepEqual(fromApp.map((f) => `${f.file}:${f.rule}`), ['src/app.css:raw length', 'src/legacy/old.css:raw colour'], 'no allow glob: legacy counts');

  // The command line: --root, and package.json of the scanned dir's app.
  const sink = () => { let text = ''; return { write: (s) => { text += s; }, text: () => text }; };
  const a = sink();
  assert.equal(main(['--root', app], a), 1);
  assert.match(a.text(), /^src\/app\.css:1: raw length: width: 6px\n/);
  assert.doesNotMatch(a.text(), /legacy|foundation|brand/, 'package.json of --root adds its allow globs');
  const b = sink();
  const cwd = process.cwd();
  process.chdir(root);
  try {
    assert.equal(main(['--dir', 'web/src'], b), 1);
  } finally {
    process.chdir(cwd);
  }
  assert.equal(b.text(), 'web/src/app.css:1: raw length: width: 6px\ndesign-check: 1 raw look value(s); use tokens (docs/design-language.md) or mark a real exception with "design-allow: <reason>"\n'
    + '      1  raw length → --ds-space-* (gaps, padding), --ds-type-* (font-size), --ds-radius-* (roles), --ds-size-* (own geometry)\n'
    + '  Most lengths, weights, line heights, durations, easings and z-index in CSS move with: node scripts/design-codemod.mjs <css files> (dry run; --write)\n');
  writeFileSync(join(app, 'src/app.css'), '.ok { width: var(--ds-size-44); }');
  const c = sink();
  assert.equal(main(['--root', root, '--dir', 'web/src'], c), 0);
  assert.equal(c.text(), 'design-check: ok\n');
} finally {
  rmSync(root, { recursive: true, force: true });
}

// :has() on the document or the shell restyles the whole document: an attribute instead.
assert.deepEqual(rules(checkCss(`html:has(dialog[open]) .a { opacity: 0; }
:where(html:has(meta[name='x'])) .b { color: var(--ds-color-text); }
.app-shell-column:has(> .app-shell-nav > .ds-dock) > .app-shell-main { padding: 0; }
.app-shell-column:not(:has(> .app-shell-footer)) { padding: 0; }
:root:has(.x) { color: var(--ds-color-text); }`)), Array(5).fill('shell :has() (set an attribute instead)'));
assert.deepEqual(checkCss(`.ds-group:not(:has(> li > .lead)) { padding: 0; }
:root[data-ds-head='inside'] .ds-section:has(+ .ds-group) { padding: 0; }
.app-shell-main .askpage:has(.x) { padding: 0; }
html[data-sheet-open] .ds-tabbar { opacity: 0; }
@media (width >= 900px) { .app-shell[data-sidebar] { flex-direction: row; } }`), [], 'a :has() inside the page and attribute selectors pass');
// The registry's own CSS keeps to it
for (const file of ['design/components.css', 'design/tokens.css', 'pwa-shell/shell.css', 'sheet/sheet.css', 'motion/motion.css', 'toast/toast.css', 'touch/touch.css', 'scroll-edges/scroll-edges.css']) {
  const { readFileSync, existsSync } = await import('node:fs');
  const path = source(file);
  if (!existsSync(path)) continue;
  assert.deepEqual(checkShellHas(readFileSync(path, 'utf8')), [], `${file}: no :has() on the shell`);
}

// Undefined tokens (F130): a var(--ds-*) without a fallback that no file defines drops the whole
// declaration; definitions come from every scanned file, the module's own included.
{
  const defined = definedTokens(':root { --ds-color-text: #000; --ds-size-180: 180px; }');
  definedTokens(`el.style.setProperty('--ds-local', '1'); const s = { '--ds-cols': 3 };`, defined);
  assert.deepEqual(checkUndefinedTokens(`.a { grid-template-columns: repeat(auto-fill, minmax(var(--ds-size-160), 1fr)); }
.b { width: var(--ds-size-180); max-width: var(--ds-size-300, 100%); }
.c { --ds-own: 4px; gap: var(--ds-own); color: var(--ds-color-text); }
.d { flex: var(--ds-cols); height: var( --ds-local ); }
/* var(--ds-size-999) in a comment */
.e { width: var(--ds-size-400); } /* design-allow: set by the embedding page */`, definedTokens('.c { --ds-own: 4px; }', defined)).map((f) => f.text), ['var(--ds-size-160)'], 'with a fallback, defined in the app, by a style key or setProperty, in a comment and allowed: pass');
  assert.deepEqual(checkUndefinedTokens(`const s = { width: 'var(--ds-size-560)' };`, defined, 'ts').map((f) => f.rule), ['undefined token']);
  // A scan with the module's tokens finds them; without a token file the rule is off
  const dir = mkdtempSync(join(tmpdir(), 'design-check-tokens-'));
  try {
    mkdirSync(join(dir, 'src/foundation'), { recursive: true });
    writeFileSync(join(dir, 'src/app.css'), '.tiles { width: var(--ds-size-160); }');
    assert.deepEqual(scan({ root: dir }), [], 'no token file: off');
    writeFileSync(join(dir, 'src/foundation/design-tokens.css'), ':root { --ds-color-text: #000; --ds-size-180: 180px; }');
    assert.deepEqual(scan({ root: dir }).map((f) => `${f.file}:${f.line}:${f.rule}`), ['src/app.css:1:undefined token']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  // The module's own components read only tokens it defines
  const { readFileSync } = await import('node:fs');
  const moduleDefined = new Set();
  for (const file of ['design/tokens.css', 'design/components.css', 'design/Design.tsx', 'design/DesignShell.tsx', 'design/DesignKit.tsx']) definedTokens(readFileSync(source(file), 'utf8'), moduleDefined);
  for (const file of ['design/components.css']) assert.deepEqual(checkUndefinedTokens(readFileSync(source(file), 'utf8'), moduleDefined).map((f) => `${f.line}: ${f.text}`), [], `${file}: every token it reads is defined`);
}

console.log('design-check ok');
