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

const { checkCss, checkTs, checkShellHas, checkUndefinedTokens, definedTokens, checkUsage, checkFixedLayer, compareBaseline, USAGE_RULES, HINTS, scan, main } = await import(pathToFileURL(resolve(source('design/design-check.mjs'))).href);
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

// Usage rules (the ESLint rules that need no ESLint), one case per rule and what must pass.
{
  const usage = (code, options) => checkUsage(code, options).map((f) => `${f.line}:${f.rule}:${f.text}`);
  const cases = {
    'no-raw-input': ['<input />', '<input type={"checkbox"} />', 'const a = ok ? <input type="text" /> : null;'],
    'no-raw-select': ['<select><option>a</option></select>'],
    'no-raw-textarea': ['<textarea rows={3} />'],
    'no-number-input': ['<input type="number" />', '<Field label="Betrag" type="number" />'],
    'no-date-field': ['<Field label="Datum" type="date" />', "<Field\n  label={t('x')}\n  type='datetime-local'\n/>"],
    'no-raw-button': ['<button onClick={() => { if (a < b) go(); }}>Los</button>', "const a = <p>Don't <button>x</button></p>;", 'return ( // a note on the sheet\n  <button />\n);'],
    'no-raw-dialog': ['<dialog open />', '<Table<Booking> foot={<dialog />} columns={[]} />'],
    'no-raw-table': ['<table><tbody /></table>'],
    'icon-name': ["import { Icon } from './foundation/Design.js';\nconst a = <Icon name=\"nosuch\" />;", "import { Button as B } from '../foundation/Design';\nconst a = <B icon=\"nosuch\" />;"],
    'one-primary': ['<ButtonRow><Button variant="primary">A</Button><Button variant="tinted">B</Button></ButtonRow>'],
    'no-alert': ['if (!confirm("Sicher?")) return;', 'window.alert(x);', 'const a = <Button onClick={() => { if (window.confirm(t("x"))) del(); }}>x</Button>;', "ask({ confirm: 'Löschen' }); confirm('x');"],
  };
  const icons = new Set(['plus', 'trash']);
  for (const [rule, list] of Object.entries(cases)) for (const code of list) assert.deepEqual(checkUsage(code, { icons }).map((f) => f.rule), [rule], code);
  for (const id of USAGE_RULES) assert.ok(cases[id] || id === 'no-fixed-layer', `a case for ${id}`);
  for (const code of [
    '<input type="hidden" name="a" /><input type="file" />',
    '<DatePicker label="Datum" value={null} onChange={f} />',
    'const s = "<button>"; const html = `<table>${rows.join("")}</table>`; // <select>',
    'const re = /["\'`<]/; const n = useRef<Field>(null); const f = <T,>(x: T) => x; const g = <T extends object>(x: T) => x;',
    "if (!(await confirmSheet({ title: '„Strom“ löschen?', confirm: 'Löschen', danger: true }))) return;",
    'obj.confirm(); api\n  .prompt("x"); const o = { alert(x) { return x; } }; class A { confirm(): void {} }',
    "import { confirm } from './ask.js';\nif (await confirm('x')) go();",
    'function C({ confirm }) { return confirm("x"); }',
    'function f(confirm: (q: string) => boolean) { return confirm("x"); }',
    '<div><ButtonRow><Button variant="primary">A</Button></ButtonRow><ButtonRow><Button variant="primary">B</Button></ButtonRow></div>',
    "import { Icon, Button } from './foundation/Design.js';\nconst a = <><Button icon=\"plus\" /><Icon name=\"own\" extra={{ own: '<path/>' }} /></>;",
    "import { Tile } from './tile.js';\nconst a = <Tile icon=\"nosuch\" />;",
    '// design-allow: the kit has no week strip\n<button />',
    '/* design-allow-file: a game */\nconst a = <button />;',
  ]) assert.deepEqual(usage(code, { icons }), [], code);
  assert.deepEqual(usage('const x = <button>(y);\nalert("x");', { jsx: false }), ['2:no-alert:alert()'], 'a .ts file has no JSX');
  assert.deepEqual(checkFixedLayer('.a {\n  position: fixed;\n}\n/* position: fixed */\n/* design-allow: a camera layer */\n.b { position: fixed; }\n.c { background-position: fixed; }').map((f) => f.line), [2]);
  // The ids are the lint rules' (rules.json and the docs know them), each with a hint
  const { readFileSync } = await import('node:fs');
  const lint = readFileSync(source('design/eslint-design.mjs'), 'utf8') + readFileSync(source('design/stylelint-design.mjs'), 'utf8');
  for (const id of USAGE_RULES) { assert.ok(lint.includes(`'${id}': { level:`), `${id} is a lint rule`); assert.ok(HINTS[id], `${id} has a hint`); }
}

// Usage rules only warn; --strict and package.json "strict" make them fail. A baseline freezes what
// is there: only new findings fail, moved lines change nothing, fixed ones are listed.
{
  const dir = mkdtempSync(join(tmpdir(), 'design-check-baseline-'));
  const run = (...args) => { let text = ''; const code = main(['--root', dir, ...args], { write: (t) => { text += t; } }); return { code, text }; };
  const file = join(dir, 'design-baseline.json');
  const { readFileSync, renameSync } = await import('node:fs');
  const read = () => JSON.parse(readFileSync(file, 'utf8'));
  try {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src/a.tsx'), 'export const A = () => <button>x</button>;\n');
    let r = run();
    assert.equal(r.code, 0, 'a usage rule warns');
    assert.match(r.text, /^design-check: ok\ndesign-check: 1 warning\(s\), they do not fail/);
    assert.match(r.text, /src\/a\.tsx:1/);
    assert.equal(JSON.parse(run('--json').text)[0].level, 'warn');
    r = run('--strict');
    assert.equal(r.code, 1);
    assert.match(r.text, /^src\/a\.tsx:1: no-raw-button: <button>\ndesign-check: 1 finding\(s\)/);

    writeFileSync(join(dir, 'src/a.css'), '.a { width: 6px; }\n.b { width: 6px; }\n.c { gap: 3px; }\n');
    r = run('--baseline', file);
    assert.equal(r.code, 2, 'a missing baseline is an error, not an empty one');
    assert.match(r.text, /not found; create it with --write-baseline/);
    r = run('--write-baseline');
    assert.equal(r.code, 0);
    assert.deepEqual(read().findings, { 'src/a.css': { 'raw length': { 'gap: 3px': 1, 'width: 6px': 2 } }, 'src/a.tsx': { 'no-raw-button': { '<button>': 1 } } });
    r = run('--baseline', file);
    assert.deepEqual([r.code, r.text], [0, 'design-check: ok (4 finding(s) in the baseline)\n']);

    // package.json names it, so the app's CI line stays as it is
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ designCheck: { baseline: 'design-baseline.json' } }));
    writeFileSync(join(dir, 'src/a.css'), '\n\n.new { color: var(--x); }\n.c { gap: 3px; }\n.b { width: 6px; }\n.a { width: 6px; }\n');
    assert.equal(run().text, 'design-check: ok (4 finding(s) in the baseline)\n', 'moved and reordered lines');

    // One more of a known one, a new one, a new usage finding: all fail
    writeFileSync(join(dir, 'src/a.css'), '.a { width: 6px; }\n.b { width: 6px; }\n.d { width: 6px; }\n.c { gap: 5px; }\n');
    writeFileSync(join(dir, 'src/a.tsx'), 'export const A = () => <><button>x</button><select /></>;\n');
    r = run();
    assert.equal(r.code, 1);
    assert.match(r.text, /src\/a\.css:3: raw length: width: 6px \(3 here on lines 1, 2, 3; 2 in the baseline\)\n/);
    assert.match(r.text, /src\/a\.css:4: raw length: gap: 5px\n/);
    assert.match(r.text, /no-raw-select: <select>\n/);
    assert.doesNotMatch(r.text, /no-raw-button/);
    assert.match(r.text, /1 finding\(s\) of the baseline are fixed; take them out with --write-baseline:\n  src\/a\.css: raw length: gap: 3px\n/);
    // Writing again shrinks it and never takes in what is new
    r = run('--write-baseline');
    assert.equal(r.code, 1);
    assert.match(r.text, /1 fixed one\(s\) taken out\n  New findings are not taken in/);
    assert.deepEqual(read().findings, { 'src/a.css': { 'raw length': { 'width: 6px': 2 } }, 'src/a.tsx': { 'no-raw-button': { '<button>': 1 } } });

    // A renamed file keeps its entries; a directory that was not scanned keeps its own
    writeFileSync(join(dir, 'src/a.tsx'), 'export const A = () => <button>x</button>;\n');
    writeFileSync(join(dir, 'src/a.css'), '.a { width: 6px; }\n.b { width: 6px; }\n');
    renameSync(join(dir, 'src/a.css'), join(dir, 'src/z.css'));
    assert.equal(run().text, 'design-check: ok (3 finding(s) in the baseline)\n');
    mkdirSync(join(dir, 'src/sub'));
    assert.equal(run('--dir', 'src/sub', '--baseline', file).text, 'design-check: ok\n');
    assert.equal(run('--write-baseline').code, 0);
    assert.deepEqual(Object.keys(read().findings), ['src/a.tsx', 'src/z.css']);
    // The same file from another root
    { let text = ''; assert.equal(main(['--root', resolve(dir, '..'), '--dir', `${dir.split(/[\\/]/).pop()}/src`, '--baseline', file], { write: (t) => { text += t; } }), 0, text); }

    // A rule that came after the baseline warns until the next --write-baseline
    const old = read();
    old.rules = old.rules.filter((id) => id !== 'no-raw-select');
    writeFileSync(file, JSON.stringify(old));
    writeFileSync(join(dir, 'src/a.tsx'), 'export const A = () => <><button>x</button><select /></>;\n');
    r = run();
    assert.equal(r.code, 0);
    assert.match(r.text, /1 warning\(s\), they do not fail \(rules newer than the baseline/);
    assert.equal(run('--strict').code, 1);
    assert.equal(run('--write-baseline').code, 0);
    assert.equal(read().findings['src/a.tsx']['no-raw-select']['<select>'], 1);
    assert.equal(run('--strict').code, 0, 'strict with a baseline: known ones pass');

    writeFileSync(file, '{');
    assert.equal(run().code, 2, 'a broken baseline is an error');
    assert.equal(run('--baseline').code, 2, 'no file name');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  // A gone file's entries go to a new file, not to one the baseline already knows
  const b = { findings: { 'old.tsx': { r: { t: 1 } }, 'known.tsx': { r: { u: 1 } } } };
  const f = (key, line) => ({ key, rule: 'r', text: 't', line });
  const c = compareBaseline([f('known.tsx', 1), f('new.tsx', 2)], b, (k) => k === 'old.tsx');
  assert.deepEqual(c.fresh.map((x) => x.key), ['known.tsx']);
}

console.log('design-check ok');
