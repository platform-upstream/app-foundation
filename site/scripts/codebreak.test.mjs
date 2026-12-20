// The one rule for where code wraps (src/codeBreak.ts): never at a hyphen, at spaces, inside a word
// only after a "/" that follows a name (or a ".", "," or "|" of a long word); the pieces add no text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importTs } from './lib/import-ts.mjs';
const { codeParts, codeBreaks, codePiecesHtml, inlineParts, indentOf } = await importTs(new URL('../src/codeBreak.ts', import.meta.url));

const text = (html) => html.replace(/<[^>]+>/g, '');
// The pieces a line may break between: spaces and <wbr>; everything in one .docs-nw stays whole
const whole = (html) => [...html.matchAll(/<span class="docs-(?:nw|any)">([^<]*)<\/span>/g)].map((m) => m[1]);

test('a name with leading hyphens stays whole', () => {
  for (const name of ['--ds-radius-surface', '-apple-system', '-modules', '--transport', 'app-foundation']) {
    assert.deepEqual(codeParts(name), [name]);
  }
  assert.deepEqual(codeParts('var(--ds-gap);'), ['var(--ds-gap);']);
  // up to 26 characters the call stays whole (it wraps at the space before it), a longer one only after its "("
  assert.deepEqual(codeParts('var(--ds-radius-surface);'), ['var(--ds-radius-surface);']);
  assert.deepEqual(codeParts('var(--ds-color-bg-surface);'), ['var(', '--ds-color-bg-surface);']);
});

test('code breaks at spaces and after a slash that follows a name, never after ./', () => {
  assert.deepEqual(codeParts('go run example.org/app-foundation/cmd/design-mcp@latest'),
    ['go', ' ', 'run', ' ', 'example.org/', 'app-foundation/', 'cmd/', 'design-mcp@latest']);
  assert.deepEqual(codeParts("'./foundation/AppShell.js'"), ["'./foundation/", "AppShell.js'"]);
  assert.deepEqual(codeParts('  gap: 8px;'), ['  ', 'gap:', ' ', '8px;']);
});

test('a long word also breaks after a dot, comma or pipe, a short one does not', () => {
  assert.deepEqual(codeParts('dialog.ds-sheet[data-closing]'), ['dialog', '.ds-sheet[data-closing]']);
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
  assert.match(codePiecesHtml(src), /example\.org\/<\/span><wbr><span class="docs-nw">app-foundation\//);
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

test('a URL may wrap after its scheme; a host that fits stays whole', () => {
  assert.deepEqual(codeParts('https://platform-upstream.github.io/app-foundation'), ['https://', 'platform-upstream.github.io/', 'app-foundation']);
});

test('a call chain may wrap before its next member', () => {
  const html = '<pre><code><span class="line"><span>d</span><span>.toLowerCase</span><span>()</span><span>.includes</span><span>(q)</span></span></code></pre>';
  const out = codeBreaks(html);
  assert.equal(text(out), text(html));
  assert.match(out, /\(\)<\/span><\/span><wbr><span><span class="docs-nw">\.includes/);
  assert.doesNotMatch(out, /d<\/span><\/span><wbr>/);
});

test('a file name keeps its short extension, the slash is the place to wrap', () => {
  assert.deepEqual(codeParts("'./foundation/scroll-edges.css'"), ["'./foundation/", "scroll-edges.css'"]);
  assert.deepEqual(codeParts("'./scripts/eslint-design.mjs';"), ["'./scripts/", "eslint-design.mjs';"]);
  assert.deepEqual(codeParts('src/foundation/design-tokens.css'), ['src/', 'foundation/', 'design-tokens.css']);
  assert.deepEqual(inlineParts('design-tokens.css'), ['design-tokens.css']);
  // a long name after the dot still may (before the dot, as a member)
  assert.deepEqual(codeParts('dialog.ds-sheet[data-closing]'), ['dialog', '.ds-sheet[data-closing]']);
});

test('a long word may wrap after a call\'s "(" and after "=" before a value', () => {
  assert.deepEqual(codeParts('var(--ds-color-text-accent);'), ['var(', '--ds-color-text-accent);']);
  assert.deepEqual(codeParts('var(--ds-radius-surface);'), ['var(--ds-radius-surface);']);
  assert.deepEqual(codeParts('content="width=device-width,'), ['content=', '"width=device-width,']);
  // short words and empty calls stay whole
  assert.deepEqual(codeParts('useState(0)'), ['useState(0)']);
  assert.deepEqual(codeParts('title="Belege"'), ['title="Belege"']);
  assert.deepEqual(codeParts('a.reallyLongFunctionName()'), ['a.reallyLongFunctionName()']);
});

test('highlighted tokens of a long word may wrap between members, after "(" and after "="', () => {
  const line = (...ts) => `<pre><code><span class="line">${ts.map((t) => `<span style="color:x">${t}</span>`).join('')}</span></code></pre>`;
  const breaks = (html) => text(codeBreaks(html).replace(/<wbr>/g, '|'));
  // the first member stays with its object, later ones may go to the next line
  assert.equal(breaks(line(' design', '.', 'configs', '.', 'recommended', '.rules')), ' design.configs|.recommended|.rules');
  assert.equal(breaks(line('new', ' Intl', '.RelativeTimeFormat', '(', "'de-CH'", ',')), "new Intl.RelativeTimeFormat(|'de-CH',");
  assert.equal(breaks(line(' content', '=', '"width=device-width,', ' x')), ' content=|"width=device-width, x');
  // a short word does not: `d.a.b`, `f('x')`, `title="Belege"`
  assert.equal(breaks(line('d', '.', 'a', '.b', '(', "'x'", ')')), "d.a.b('x')");
  assert.equal(breaks(line(' title', '=', '"Belege"')), ' title="Belege"');
  assert.equal(breaks(line(' var', '(--ds-gap)', ';')), ' var(--ds-gap);');
  // CSS writes the arguments as one token: the wrap goes after its "("
  // only where the call would not fit a 320 phone's line after its hang: 26 characters, half the indent counted
  assert.equal(breaks(line('  border-radius', ':', ' var', '(--ds-radius-surface)', ';')), '  border-radius: var(--ds-radius-surface);');
  assert.equal(breaks(line('  background', ':', ' var', '(--ds-color-bg-surface)', ';')), '  background: var(|--ds-color-bg-surface);');
  assert.equal(breaks(line('    --brand-font-numeric', ':', ' var', '(--brand-font-display)', ';')), '    --brand-font-numeric: var(|--brand-font-display);');
  assert.equal(breaks(line('--brand-font-numeric', ':', ' var', '(--brand-font-display)', ';')), '--brand-font-numeric: var(--brand-font-display);');
  assert.equal(breaks(line(' title', '=', '"Nebenkosten"')), ' title=|"Nebenkosten"');
  // never after a minus, and the text stays the same
  const html = line('value={', '-', 'b', '.amount}');
  assert.equal(text(codeBreaks(html)), text(html));
});

test('a file name stays whole in its last path segment, a host keeps its port', () => {
  assert.deepEqual(codeParts('examples/design-lab/e2e/controls.spec.ts'), ['examples/', 'design-lab/', 'e2e/', 'controls.spec.ts']);
  assert.deepEqual(codeParts('examples/design-lab/e2e/v127-fix.spec.ts'), ['examples/', 'design-lab/', 'e2e/', 'v127-fix.spec.ts']);
  assert.deepEqual(codeParts('frontendregistry/sources/design/types.d.ts,'), ['frontendregistry/', 'sources/', 'design/', 'types.d.ts,']);
  assert.deepEqual(codeParts('http://<name>.<namespace>.svc.cluster.local:<port>'), ['http://', '<name>.<namespace>.svc', '.cluster.local:<port>']);
  // a host of up to 28 characters before a path stays whole
  assert.deepEqual(codeParts('https://platform-upstream.github.io/app-foundation'), ['https://', 'platform-upstream.github.io/', 'app-foundation']);
});

test('a piece still over 28 characters may wrap after an "=" before a name', () => {
  assert.deepEqual(inlineParts('interactive-widget=resizes-content'), ['interactive-widget=', 'resizes-content']);
  assert.deepEqual(codeParts('content="width=device-width,'), ['content=', '"width=device-width,']);
  assert.equal(codePiecesHtml('a interactive-widget=resizes-content').replace(/<[^>]+>/g, ''), 'a interactive-widget=resizes-content');
});

test('a hash wraps in pieces of 8, its lead and closing quote stay on a piece, text unchanged', () => {
  const src = "style-src 'self' 'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg='";
  assert.deepEqual(codeParts(src), ['style-src', ' ', "'self'", ' ', "'sha256-gYiS/BvZ", 'vRcK27JI', 'XTuwhZ3h', 's2+VJ1X+', '2gUlE+fa', "rlg='"]);
  assert.equal(text(codePiecesHtml(src)), src);
  assert.ok(codeParts(src).every((p) => p.length <= 16));
  // no digits or one case only: a name, not a hash
  assert.deepEqual(codeParts('frontendregistry/sources'), ['frontendregistry/', 'sources']);
});

test('a name chain wraps before a member, the first member staying with its object', () => {
  assert.deepEqual(codeParts('identity.Options.ServiceTokens'), ['identity.Options', '.ServiceTokens']);
  assert.deepEqual(codeParts('designdocs.Component.Keywords'), ['designdocs.Component', '.Keywords']);
  // a call keeps its object and method together and wraps after its "("
  assert.deepEqual(codeParts('formErrors(schema.safeParse(values).error?.issues)'), ['formErrors(', 'schema.safeParse(', 'values).error?.issues)']);
});

test('a rule id wraps after a hyphen of its name, never at its dot', () => {
  assert.deepEqual(codeParts('search-filter.no-blank-while-searching'), ['search-filter.no-', 'blank-', 'while-', 'searching']);
  assert.deepEqual(codeParts('accessibility.not-colour-alone'), ['accessibility.not-', 'colour-', 'alone']);
  assert.deepEqual(codeParts('settings.one'), ['settings.one']);
});

test('a long selector wraps before :is( or :has( and before an attribute, not after "("', () => {
  assert.deepEqual(codeParts('.app-shell-main:has(.askpage)'), ['.app-shell-main', ':has(.askpage)']);
  assert.deepEqual(codeParts(".ds-field__select)[aria-invalid='true']"), ['.ds-field__select)', '[aria-invalid=', "'true']"]);
});

test('in a code block a host over 20 characters may wrap before a dot (its line is narrower)', () => {
  assert.deepEqual(codeParts('https://platform-upstream.github.io/app-foundation', true), ['https://', 'platform-upstream', '.github.io/', 'app-foundation']);
  assert.deepEqual(codeParts('https://example.org/app-foundation', true), ['https://', 'example.org/', 'app-foundation']);
});
