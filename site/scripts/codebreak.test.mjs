// The one rule for where code wraps (src/codeBreak.ts): never at a hyphen, at spaces, inside a word
// only after a "/" that follows a name (or a ".", "," or "|" of a long word); the pieces add no text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeParts, codeBreaks, codePiecesHtml, inlineParts, indentOf } from '../src/codeBreak.ts';

const text = (html) => html.replace(/<[^>]+>/g, '');
// The pieces a line may break between: spaces and <wbr>; everything in one .docs-nw stays whole
const whole = (html) => [...html.matchAll(/<span class="docs-(?:nw|any)">([^<]*)<\/span>/g)].map((m) => m[1]);

test('a name with leading hyphens stays whole', () => {
  for (const name of ['--ds-radius-surface', '-apple-system', '-modules', '--transport', 'app-foundation']) {
    assert.deepEqual(codeParts(name), [name]);
  }
  assert.deepEqual(codeParts('var(--ds-color-bg-surface);'), ['var(--ds-color-bg-surface);']);
});

test('code breaks at spaces and after a slash that follows a name, never after ./', () => {
  assert.deepEqual(codeParts('go run example.org/app-foundation/cmd/design-mcp@latest'),
    ['go', ' ', 'run', ' ', 'example.', 'org/', 'app-foundation/', 'cmd/', 'design-mcp@latest']);
  assert.deepEqual(codeParts("'./foundation/AppShell.js'"), ["'./foundation/", "AppShell.js'"]);
  assert.deepEqual(codeParts('  gap: 8px;'), ['  ', 'gap:', ' ', '8px;']);
});

test('a long word also breaks after a dot, comma or pipe, a short one does not', () => {
  assert.deepEqual(codeParts('dialog.ds-sheet[data-closing]'), ['dialog.', 'ds-sheet[data-closing]']);
  assert.deepEqual(codeParts('a.b-c'), ['a.b-c']);
  assert.deepEqual(codeParts("'one'|'two'|'three'|'four'|'five'"), ["'one'|", "'two'|", "'three'|", "'four'|", "'five'"]);
});

test('inline code up to 28 characters is one piece, spaces included', () => {
  assert.deepEqual(inlineParts('npx design-check src'), ['npx design-check src']);
  assert.ok(inlineParts('node scripts/design-codemod.mjs src/**/*.css').length > 1);
});

test('the HTML adds no text: copying gives the source', () => {
  const src = 'go run example.org/app-foundation/cmd/design-mcp@latest --transport stdio';
  assert.equal(text(codePiecesHtml(src)), src);
  assert.ok(whole(codePiecesHtml(src)).includes('--transport'));
  assert.match(codePiecesHtml(src), /org\/<\/span><wbr><span class="docs-nw">app-foundation\//);
});

test('highlighted lines keep their indent for a hanging wrap, text unchanged', () => {
  const html = '<pre class="shiki"><code><span class="line"><span>.a {</span></span>\n<span class="line"><span>    border-radius: var(--ds-radius-surface);</span></span>\n<span class="line"><span>}</span></span></code></pre>';
  const out = codeBreaks(html);
  assert.equal(text(out), text(html));
  assert.match(out, /<span class="line" style="--docs-indent:4"><span><span class="docs-ind">    <\/span>/);
  assert.equal((out.match(/--docs-indent/g) ?? []).length, 1);
  assert.ok(whole(out).includes('var(--ds-radius-surface);'));
  assert.equal(indentOf('\t  x'), 4);
});

test('a line of tags may wrap between two tags', () => {
  assert.deepEqual(codeParts('<PageFooter><ActionBar'), ['<PageFooter>', '<ActionBar']);
  // shiki writes ">" as it is and "<" as &#x3C;
  assert.deepEqual(codeParts('phoneOnly>&#x3C;Button'), ['phoneOnly>', '&#x3C;Button']);
  const out = codeBreaks('<pre><code><span class="line"><span>phoneOnly></span><span style="color:x">&#x3C;</span><span>Button</span></span></code></pre>');
  assert.match(out, /phoneOnly><\/span><\/span><wbr><span style="color:x"><span class="docs-nw">&#x3C;/);
  assert.equal(text(out), 'phoneOnly>&#x3C;Button');
});

test('a minus token stays with the name after it', () => {
  const html = '<pre><code><span class="line"><span style="color:a">value={</span><span style="color:b">-</span><span style="color:c">b</span><span style="color:d">.amount}</span></span></code></pre>';
  const out = codeBreaks(html);
  assert.equal(text(out), text(html));
  assert.match(out, /<span class="docs-nw"><span style="color:b"><span class="docs-nw">-<\/span><\/span><span style="color:c"><span class="docs-nw">b<\/span><\/span><\/span>/);
});

test('a tag text may wrap after the tag and before its end tag', () => {
  assert.deepEqual(codeParts('"primary">Speichern</Button>'), ['"primary">', 'Speichern', '</Button>']);
  assert.deepEqual(codeParts('&gt;Speichern&lt;/'), ['&gt;', 'Speichern', '&lt;/']);
  assert.deepEqual(codeParts('a=>b'), ['a=>', 'b']);
});

test('a URL may wrap after its scheme', () => {
  assert.deepEqual(codeParts('https://platform-upstream.github.io/app-foundation'), ['https://', 'platform-upstream.', 'github.', 'io/', 'app-foundation']);
});

test('a call chain may wrap before its next member', () => {
  const html = '<pre><code><span class="line"><span>d</span><span>.toLowerCase</span><span>()</span><span>.includes</span><span>(q)</span></span></code></pre>';
  const out = codeBreaks(html);
  assert.equal(text(out), text(html));
  assert.match(out, /\(\)<\/span><\/span><wbr><span><span class="docs-nw">\.includes/);
  assert.doesNotMatch(out, /d<\/span><\/span><wbr>/);
});
