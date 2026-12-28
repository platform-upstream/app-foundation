// Tests of the generated agent data and of the module's lint rules (node --test scripts/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..');
const design = join(repo, 'frontendregistry', 'sources', 'design');
const data = join(repo, 'designdocs', 'data');
const json = (f) => JSON.parse(readFileSync(join(data, f), 'utf8'));

test('the always-loaded AGENTS snippet stays under 8 KB and names the ways in', () => {
  const snippet = readFileSync(join(design, 'AGENTS.design.md'), 'utf8');
  assert.ok(Buffer.byteLength(snippet) < 8192, `AGENTS.design.md is ${Buffer.byteLength(snippet)} bytes`);
  for (const s of ['llms.txt', 'cmd/design-mcp', 'check_snippet', 'eslint-design.mjs', 'stylelint-design.mjs']) assert.ok(snippet.includes(s), `snippet names ${s}`);
  assert.ok(!/frontend-registry:(begin|end)/.test(snippet), 'the markers come from the registry, not the source');
});

test('components.json covers every component with props, a page and an import', () => {
  const { components } = json('components.json');
  assert.ok(components.length >= 90, `${components.length} components`);
  for (const c of components) {
    assert.ok(c.page && c.url && c.markdown && c.import.includes(c.name), c.name);
    assert.ok(existsSync(join(data, 'pages', `${c.page}.md`)), `${c.name}: page ${c.page}.md`);
  }
});

test('tokens.json is DTCG with modes; the index has contrast for colours', () => {
  const tokens = json('tokens.json');
  assert.match(tokens.$schema, /designtokens\.org/);
  const resolver = json('resolver.json');
  assert.ok(resolver, 'resolver.json');
  for (const mode of ['dark', 'finance-light', 'finance-dark']) assert.ok(existsSync(join(data, 'modes', `${mode}.json`)), `modes/${mode}.json`);
  const { tokens: index } = json('tokens-index.json');
  const text = index.find((t) => t.name === '--ds-color-text');
  assert.ok(text?.contrast?.light?.page >= 4.5 && text.contrast.dark.page >= 4.5, 'text contrast AA in light and dark');
});

test('every lint rule points at usage rules that exist', () => {
  const { rules, lint } = json('rules.json');
  const ids = new Set(rules.map((r) => r.id));
  assert.equal(ids.size, rules.length, 'rule ids are unique');
  for (const l of lint) for (const r of l.rules) assert.ok(ids.has(r), `${l.id} → ${r}`);
});

test('icons.json keywords in English and German', () => {
  const { icons } = json('icons.json');
  const trash = icons.find((i) => i.name === 'trash');
  assert.ok(trash.en.length && trash.de.includes('Löschen'));
});

test('German search terms: every component has some, and the site search finds by them', async (t) => {
  const { components } = json('components.json');
  for (const c of components) assert.ok(c.keywords?.length, `${c.name} has German keywords`);
  const searchFile = join(here, '..', 'src', 'generated', 'search.json');
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (!existsSync(searchFile) || major < 22 || (major === 22 && minor < 18)) return t.skip('needs gen output and Node 22.18+ (type stripping)');
  const { searchRank, synonymTable } = await import(join(here, '..', 'src', 'searchRank.ts'));
  const { score } = await import(join(here, '..', 'src', 'foundation', 'palette.ts'));
  const { entries, synonyms } = JSON.parse(readFileSync(searchFile, 'utf8'));
  const table = synonymTable(synonyms);
  const top = (q) => searchRank(entries.filter((e) => e.kind === 'component' || e.kind === 'page'), q, table, score)[0]?.label;
  for (const [q, want] of [['betrag eingeben', ['AmountField', 'Amount field']], ['datum wählen', ['DatePicker', 'Date picker']], ['Schalter', ['SwitchButton', 'Switch button']], ['Hinweis', ['Banner', 'InfoTip', 'Info tip']], ['Knopf', ['Button']], ['Zeitraum', ['Segment', 'Figure', 'MonthHead', 'DateRangePicker']]]) {
    assert.ok(want.includes(top(q)), `site search "${q}" → ${top(q)}`);
  }
});

// ESLint rules (RuleTester with a TypeScript parser)
const { RuleTester } = await import('eslint');
const tsParser = (await import('./lib/oxc-eslint-parser.mjs')).default;
const plugin = (await import(join(design, 'eslint-design.mjs'))).default;
const tester = new RuleTester({ languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } } });
const cases = {
  'no-raw-input': { valid: ['<Field label="Betrag" inputMode="decimal" />', '<input type="hidden" name="x" />'], invalid: ['<input type="checkbox" />', '<input />'] },
  'no-raw-select': { valid: ['<Select label="Konto" options={[]} />'], invalid: ['<select><option>a</option></select>'] },
  'no-raw-textarea': { valid: ['<TextArea label="Notiz" />'], invalid: ['<textarea />'] },
  'no-number-input': { valid: ['<Field inputMode="decimal" />'], invalid: ['<input type="number" />', '<Field type="number" />'] },
  'no-date-field': { valid: ['<DatePicker label="Datum" value={null} onChange={f} />', '<Field type="email" />'], invalid: ['<Field label="Datum" type="date" />'] },
  'no-raw-button': { valid: ['<Button>Speichern</Button>'], invalid: ['<button>Speichern</button>'] },
  'no-raw-dialog': { valid: ['<Sheet open title="x" />'], invalid: ['<dialog open />'] },
  'no-raw-table': { valid: ['<Table columns={[]} rows={[]} />'], invalid: ['<table />'] },
  'icon-name': { valid: ['<Icon name="trash" />', '<Button icon="plus">Neu</Button>'], invalid: ['<Icon name="delete" />', '<Button icon="sparkle">KI</Button>'] },
  'one-primary': { valid: ['<ButtonRow><Button variant="primary">A</Button><Button>B</Button></ButtonRow>'], invalid: ['<ButtonRow><Button variant="primary">A</Button><Button variant="primary">B</Button></ButtonRow>'] },
  'no-alert': { valid: ['toast("Gespeichert")'], invalid: ['alert("x")', 'window.confirm("x")'] },
};
for (const [id, c] of Object.entries(cases)) {
  test(`eslint design/${id}`, () => {
    tester.run(id, plugin.rules[id], {
      valid: c.valid.map((code) => ({ code: `${code};`, filename: 'src/x.tsx' })),
      invalid: c.invalid.map((code) => ({ code: `${code};`, filename: 'src/x.tsx', errors: 1 })),
    });
  });
}

test('the ESLint parser reads TypeScript syntax, places reports and refuses broken code', async () => {
  const { Linter } = await import('eslint');
  const lint = (code) => new Linter().verify(code, [{ files: ['**/*.tsx'], languageOptions: { parser: tsParser }, plugins: { design: plugin }, rules: { 'design/no-raw-button': 'error', 'design/no-alert': 'error' } }], { filename: 'src/x.tsx' }).map((m) => [m.ruleId, m.line, m.column]);
  assert.deepEqual(lint('type A = { b?: string };\nconst f = <T,>(a: T) => a as unknown as A;\n// eslint-disable-next-line design/no-alert\nalert(f<number>(1)!.b);\nconst c = <p>ä😀<button /></p>;\nalert(c satisfies object);'),
    [['design/no-raw-button', 5, 17], ['design/no-alert', 6, 1]]);
  assert.deepEqual(lint('const a = 1;\nconst = 2;'), [[null, 2, 7]]);
});

// Stylelint needs Node 22.22+ (the CI image has Node 20): skipped there, run on the Pages build
const [major, minor] = process.versions.node.split('.').map(Number);
const stylelintOk = major > 22 || (major === 22 && minor >= 22);
test('stylelint design rules', { skip: !stylelintOk && 'Node < 22.22' }, async () => {
  const stylelint = (await import('stylelint')).default;
  const designCss = (await import(join(design, 'stylelint-design.mjs'))).default;
  const lint = async (code) => (await stylelint.lint({ code, config: { plugins: designCss(stylelint), rules: { ...designCss.recommended, 'design/undefined-token': [true, { tokens: join(design, 'tokens.css') }] } } })).results[0].warnings.map((w) => w.rule);
  assert.deepEqual(await lint('.a { padding: var(--ds-space-8); color: var(--ds-color-text); }'), []);
  assert.ok((await lint('.a { color: #ff0000; }')).includes('design/tokens-only'));
  assert.ok((await lint('.a { color: var(--ds-color-txt); }')).includes('design/undefined-token'));
  assert.ok((await lint('.a { position: fixed; }')).includes('design/no-fixed-layer'));
});

test('site search: everyday words in English and German find the right page or component first', async (t) => {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 18)) return t.skip('needs Node 22.18+ (type stripping)');
  const { searchRank, synonymTable } = await import(join(here, '..', 'src', 'searchRank.ts'));
  const { score } = await import(join(here, '..', 'src', 'foundation', 'palette.ts'));
  const data = JSON.parse(readFileSync(join(here, '..', 'src', 'generated', 'search.json'), 'utf8'));
  const table = synonymTable(data.synonyms);
  const golden = {
    checkbox: 'CheckboxField', häkchen: 'CheckboxField', 'radio buttons': 'RadioGroupField', dropdown: 'Select', modal: 'Sheet', 'modal dialog': 'Sheet',
    'bottom sheet': 'Sheet', spinner: 'Skeleton', 'loading spinner': 'Skeleton', toggle: 'SwitchButton', schalter: 'SwitchButton',
    tooltip: 'InfoTip', fehlermeldung: 'Field', 'betrag eingeben': 'AmountField', 'zahl eingeben': 'NumberField', zahlen: 'NumberField',
    'date field': 'DatePicker', 'datum wählen': 'DatePicker', abstand: 'Spacing', formulare: 'Forms', writing: 'Language', sprache: 'Language',
    'dark mode': 'Colour', button: 'Button', 'icon button': 'Icon button', knopf: 'Button', 'leerer zustand': 'EmptyState',
    tabelle: 'Table', suche: 'Search', schatten: 'Elevation', akkordeon: 'Disclosure', snackbar: 'Toasts',
  };
  const wrong = [];
  for (const [q, want] of Object.entries(golden)) {
    const top = searchRank(data.entries, q, table, score)[0];
    if (top?.label !== want) wrong.push(`${q}: ${top ? `${top.kind} ${top.label}` : 'nothing'}, want ${want}`);
  }
  assert.deepEqual(wrong, []);
});

test('site search as shown: a component and its page are one hit, at the better place', async (t) => {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 18)) return t.skip('needs Node 22.18+ (type stripping)');
  const { searchRank, synonymTable, onePerThing } = await import(join(here, '..', 'src', 'searchRank.ts'));
  const { score } = await import(join(here, '..', 'src', 'foundation', 'palette.ts'));
  const data = JSON.parse(readFileSync(join(here, '..', 'src', 'generated', 'search.json'), 'utf8'));
  const table = synonymTable(data.synonyms);
  // The words the empty search suggests and the German ones: the page of the first meaning leads
  const shown = (q) => onePerThing(searchRank(data.entries, q, table, score).slice(0, 40), q);
  const wrong = [];
  for (const [q, want] of [['datum', 'Date picker'], ['toggle', 'Switch button'], ['betrag', 'Amount field'], ['betrag eingeben', 'Amount field'], ['knopf', 'Button'], ['schalter', 'Switch button'],
    // Common words open with the page of the thing, not with a sub-component or an unrelated alias
    ['date', 'Date picker'], ['checkbox', 'Checkbox and radio'], ['menu', 'Context menu'], ['card', 'Choice cards'], ['radio', 'Checkbox and radio']]) {
    const top = shown(q)[0];
    if (!(top?.kind === 'page' && top.label === want)) wrong.push(`${q}: ${top ? `${top.kind} ${top.label}` : 'nothing'}, want page ${want}`);
  }
  assert.deepEqual(wrong, []);
  // "checkbox" is the control, not a list row with a tick: no List page among its first hits
  assert.ok(!shown('checkbox').slice(0, 4).some((e) => e.label === 'List'), 'checkbox lists the List page');
  // Never both: no component next to its page of the same name
  const sheet = shown('sheet');
  assert.ok(!sheet.some((e) => e.kind === 'component' && e.label === 'Sheet'), 'component Sheet merged into its page');
  assert.equal(sheet.filter((e) => e.kind === 'page' && e.label === 'Sheet').length, 1);
  // A sub-component goes into the page its detail names; weak alias hits ("Daten" for "date") stay out
  const date = shown('date');
  assert.ok(!date.some((e) => e.kind === 'component' && /^Date(Field|RangePicker)$/.test(e.label)), 'DateField and DateRangePicker shown as the Date picker page');
  assert.ok(!date.slice(0, 8).some((e) => e.label === 'Table' || e.label === 'PageLead'), 'no Table or PageLead among the first hits for "date"');
  // A component named exactly as asked stays itself
  assert.equal(shown('datefield')[0]?.label, 'DateField');
  const a = { id: 'c', kind: 'component', label: 'DatePicker', href: 'x' };
  const b = { id: 'o', kind: 'component', label: 'DayHead', href: 'y' };
  const p = { id: 'p', kind: 'page', label: 'Date picker', href: 'z' };
  assert.deepEqual(onePerThing([a, b, p]).map((e) => e.id), ['p', 'o']);
});

test('the synonym table only names components, pages and token words that exist', () => {
  const { synonyms } = json('synonyms.json');
  assert.ok(synonyms.length >= 30, `${synonyms.length} entries`);
  for (const w of ['checkbox', 'dropdown', 'modal', 'fehlermeldung', 'spinner', 'abstand', 'fehler', 'formulare', 'zahlen', 'writing']) {
    assert.ok(synonyms.some((e) => e.words.includes(w)), `synonyms.yaml has ${w}`);
  }
});

test('the site never sets words in --ds-color-text-subtle (3:1, icons and decorations only)', () => {
  const css = readFileSync(join(here, '..', 'src', 'site.css'), 'utf8');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*--ds-color-text-subtle[^{}]*)\}/g)].map((m) => m[1].trim());
  assert.deepEqual(rules.filter((sel) => !/__go\b|__chev|\.ds-i\b/.test(sel)), []);
});

test('changelog: releases, changes per component, last changed', async () => {
  const { readChangelog, changesOf, lastChanged } = await import('./lib/changelog.mjs');
  const md = '# Migrating to v1.2.0\n\n## Kit\n\n- `Button busy` spins.\n- `ButtonRow` wraps.\n\n## Delete list per app\n\n- `Button` in app x\n\n# Migrating to v1.1.0\n\n- New `<Button>`.\n';
  const r = readChangelog(md);
  assert.deepEqual(r.map((x) => x.version), ['v1.2.0', 'v1.1.0']);
  assert.equal(r[0].blocks.length, 2, 'the per-app section stays out');
  assert.equal(lastChanged(r, 'Button'), 'v1.2.0');
  assert.deepEqual(changesOf(r, ['Button']).map((x) => x.notes.length), [1, 1], '`ButtonRow` is not `Button`');
});

test('changelog: leads ending on a colon, nested items, numbered steps and code', async () => {
  const { readChangelog, changelogMarkdown, changesOf } = await import('./lib/changelog.mjs');
  const md = [
    '# Migrating to v1.24.0', '', '## Kit', '', 'Steps in an app:', '', '1. Bump the pin.', '2. Allow the hash:', '', '   ```', "   style-src 'self'", '   ```', '',
    '**Changed** (an app that only bumps the pin meets these):', '', '- `Sheet` is new:', '  - `Sheet lead`: a line.', '    More of it.', '    - `Sheet foot` stacks.', '- `Row` wraps.', '',
    'Not in this release: a picker.', '', 'Delete list per app (remove after the bump):', '', '- `Row` in app x', '',
  ].join('\n');
  const [rel] = readChangelog(md);
  assert.deepEqual(rel.blocks.map((b) => [b.sub, b.text]), [
    ['Steps in an app', 'Bump the pin.'],
    ['Steps in an app', "Allow the hash: `style-src 'self'`"],
    ['**Changed** (an app that only bumps the pin meets these)', '`Sheet` is new:'],
    ['**Changed** (an app that only bumps the pin meets these)', '`Row` wraps.'],
    [null, 'Not in this release: a picker.'],
  ], 'a lead is no note, a paragraph after its list leaves it, the per-app lead stays out');
  assert.equal(rel.blocks[2].children[0].text, '`Sheet lead`: a line. More of it.');
  assert.equal(rel.blocks[2].children[0].children[0].text, '`Sheet foot` stacks.');
  const out = changelogMarkdown([{ ...rel, version: 'v1.24.0' }]);
  assert.match(out, /\*\*Steps in an app:\*\*\n\n1\. Bump the pin\.\n2\. Allow/);
  assert.match(out, /\n\*\*Changed\*\* \(an app that only bumps the pin meets these\):\n\n- `Sheet` is new:\n  - `Sheet lead`: a line\. More of it\.\n    - `Sheet foot` stacks\.\n- `Row` wraps\./);
  assert.deepEqual(changesOf([rel], ['Sheet']).map((x) => x.notes.length), [1], 'an item under a note counts');
});

test('every rule line in the page sources renders as a rule card', async () => {
  const { readdirSync } = await import('node:fs');
  const pages = join(here, '..', 'content', 'pages');
  const generated = join(here, '..', 'src', 'generated', 'pages');
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.md') ? [join(dir, e.name)] : []));
  for (const file of walk(pages)) {
    const src = readFileSync(file, 'utf8');
    const ids = [...src.matchAll(/^\s*- (?:MUST|SHOULD|NEVER) `([a-z0-9][a-z0-9.-]*)` /gm)].map((m) => m[1]);
    if (!ids.length) continue;
    const slug = file.slice(pages.length + 1, -3).replace(/\//g, '__');
    const html = readFileSync(join(generated, `${slug}.json`), 'utf8');
    for (const id of ids) assert.ok(html.includes(`id=\\"rule-${id}\\"`), `${slug}: rule ${id} renders as a card`);
  }
});
