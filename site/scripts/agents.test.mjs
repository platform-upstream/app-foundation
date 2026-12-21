// What agents read first must not teach what the checks reject: llms.txt, the AGENTS.md block, the
// core rules and every example run through design-check. Node alone, no package needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentsSnippet, llmsTxt } from './lib/agents.mjs';
import { jsdocProblems } from './lib/jsdoc.mjs';
import { checkCss, checkTs, checkUsage } from '../../frontendregistry/sources/design/design-check.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const design = join(repo, 'frontendregistry', 'sources', 'design');
const content = join(repo, 'site', 'content');
const files = (dir, ext) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(ext)).map((f) => join(dir, f)).sort();
const coreRules = readFileSync(join(content, 'agents-core.md'), 'utf8');
const page = (name, group = 'Inputs') => ({ section: 'components', slug: `components/${name.toLowerCase()}`, data: { title: name, group, components: [name], summary: `What ${name} is for, in a sentence long enough to be cut somewhere near its end.` } });
const input = (pages) => ({ SITE_URL: 'https://example.org', pages, coreRules, icons: [{ name: 'plus' }] });

const RAW = /<(?:input|select|textarea|button|dialog|table)\b|type="(?:number|date)"|\b(?:alert|confirm|prompt)\(/;
const NO = /\b(?:never|no|not|NEVER|instead of|where)\b/;

/** Code in the text that the checks reject although the words around it recommend it. */
function contradictions(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (/^Common mistakes:/.test(line)) continue;
    // A clause ends at ; or a full stop; what a "never" forbids stands after it in the same clause
    for (const clause of line.split(/;\s|\.\s/)) {
      for (const m of clause.matchAll(/`([^`]+)`/g)) {
        if (RAW.test(m[1]) && !NO.test(clause.slice(0, m.index))) out.push(m[1]);
      }
    }
  }
  return out;
}

test('the text check finds a recommended raw control and lets a forbidden one pass', () => {
  assert.deepEqual(contradictions('- Amounts: `NumberField` (never `type="number"`); dates: `<Field type="date">`.'), ['<Field type="date">']);
  assert.deepEqual(contradictions('- Dates: `DatePicker`, never `<Field type="date">`.'), []);
});

test('llms.txt, the AGENTS.md block and the core rules recommend nothing the checks reject', () => {
  const llms = llmsTxt({ ...input([page('Field')]), sections: [{ id: 'components', title: 'Components' }], components: [] });
  for (const [name, text] of [['llms.txt', llms], ['AGENTS.design.md', agentsSnippet(input([page('Field')]))], ['agents-core.md', coreRules]]) {
    assert.deepEqual(contradictions(text), [], name);
    assert.match(text, /DatePicker/, `${name} names DatePicker for dates`);
    assert.match(text, /confirmSheet/, `${name} names confirmSheet`);
  }
});

// Examples that need what an app does not: file → the rule it may break, and why
const DRAWN = {
  'button/variants.tsx': 'one-primary', // shows all variants side by side
  'media/do-one-ratio.tsx': 'raw colour', // covers drawn in place of photos
  'media/grid.tsx': 'raw colour',
  'media/shelf.tsx': 'raw colour',
  'switch-button/floating.tsx': 'raw colour', // a drawn floor plan
  'toast/do-undo.tsx': 'no-raw-button', // the toast's own markup, standing still
  'toast/open.tsx': 'no-raw-button',
};

test('every example passes design-check, except the ones that show a mistake', () => {
  const icons = new Set([...readFileSync(join(design, 'icons.ts'), 'utf8').matchAll(/^\s{2}'?([\w-]+)'?:/gm)].map((m) => m[1]));
  assert.ok(icons.has('plus'), 'the icon names are read');
  const list = files(join(content, 'examples'), '.tsx').filter((f) => !/\/dont-[^/]*$/.test(f));
  assert.ok(list.length > 50, `${list.length} examples`);
  const used = new Set();
  const found = list.flatMap((f) => {
    const source = readFileSync(f, 'utf8');
    const name = relative(join(content, 'examples'), f).split(sep).join('/');
    return [...checkUsage(source, { icons }), ...checkTs(source)].filter((x) => {
      if (DRAWN[name] !== x.rule) return true;
      used.add(name);
      return false;
    }).map((x) => `${relative(repo, f)}:${x.line}: ${x.rule}: ${x.text}`);
  });
  assert.deepEqual(found, []);
  assert.deepEqual(Object.keys(DRAWN).filter((n) => !used.has(n)), [], 'exceptions no longer needed');
});

test('the code blocks of the pages pass too', () => {
  const found = files(content, '.md').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/^```(tsx|jsx|css)\n([\s\S]*?)^```/gm)].flatMap(([, kind, code]) =>
    (kind === 'css' ? checkCss(code) : [...checkUsage(code), ...checkTs(code)])
      .filter((x) => !/^--brand-/.test(x.text)) // a brand file is where raw colours belong
      .map((x) => `${relative(repo, f)}: ${x.rule}: ${x.text}`)));
  assert.deepEqual(found, []);
});

test('the AGENTS.md block stays under 8 KB as components are added and names their file', () => {
  const pages = Array.from({ length: 70 }, (_, i) => page(`Block${i}`, `Group ${i % 9}`));
  const text = agentsSnippet({ ...input(pages), fileOf: (n) => (n === 'Block3' ? 'DesignChart.tsx' : 'Design.tsx') });
  assert.ok(Buffer.byteLength(text) < 8192, `${Buffer.byteLength(text)} bytes`);
  assert.match(text, /Block3 from `\.\/foundation\/DesignChart\.js`/);
});

test('a missing or doubled JSDoc is named with its line', () => {
  assert.deepEqual(jsdocProblems('/** A box. */\nexport function Box() {}\n', 'x.tsx'), []);
  assert.deepEqual(jsdocProblems('export const LIMIT_MAX = 3;\nexport function useBox() {}\n', 'x.tsx'), []);
  assert.match(jsdocProblems('// A box.\nexport function Box() {}\n', 'x.tsx').join(), /^x\.tsx:2: Box has no JSDoc/);
  assert.match(jsdocProblems('/** A box. */\n\nconst a = 1;\nexport const Box = () => a;\n', 'x.tsx').join(), /^x\.tsx:4: Box has no JSDoc/);
  const twice = jsdocProblems('/** A box. */\n/** Its size. */\nexport function Box() {}\n', 'x.tsx');
  assert.equal(twice.length, 1);
  assert.match(twice[0], /^x\.tsx:2: two JSDoc blocks/);
});

test('every component of the module has one JSDoc block', () => {
  const list = readdirSync(design).filter((f) => /^Design\w*\.tsx$/.test(f));
  assert.ok(list.includes('Design.tsx'));
  assert.deepEqual(list.flatMap((f) => jsdocProblems(readFileSync(join(design, f), 'utf8'), f)), []);
});
