// Module `design`: the plain logic of design-core.ts (amounts, the brand API, contrast, swipe,
// popover placement) and the design check (scripts/design-check.mjs) against clean and faulty
// app sources. Started by TestFrontendModuleLogic.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, source } from './ts.mjs';

const core = await load('design/design-core.ts');
const { formatAmount, amountTone, MASKED_AMOUNT, sanitizeBrand, applyBrand, BRAND_KEYS, parseColor, toHex, contrastRatio, checkPalette, swipeRelease, swipeOffset, swipeArmed, swipeCommitLine, SWIPE_COMMIT, swipeSettleMs, placeAt } = core;

// Slider: values snap to steps from min without float noise, a pointer maps through the thumb's
// travel, keys step, the scale takes round values with both ends.
{
  const { snapValue, sliderValueAt, sliderKey, sliderTicks, sliderFraction } = core;
  assert.equal(snapValue(0.30000000004, 0, 3, 0.1), 0.3);
  assert.equal(snapValue(0.123, 0, 1, 0.05), 0.1);
  assert.equal(snapValue(9, 0, 4, 0.1), 4);
  assert.equal(snapValue(61.4, 60, 67, 1), 61);
  assert.equal(sliderValueAt(14, 0, 128, 28, 0, 100), 0, 'the thumb centre at the start is min');
  assert.equal(sliderValueAt(114, 0, 128, 28, 0, 100), 100);
  assert.equal(sliderValueAt(64, 0, 128, 28, 0, 100), 50);
  assert.equal(sliderValueAt(-40, 0, 128, 28, 0, 100), 0, 'outside the track: the end');
  assert.equal(sliderKey('ArrowRight', 1.5, 0, 4, 0.1), 1.6);
  assert.equal(sliderKey('PageDown', 4, 0, 4, 0.1), 3.6);
  assert.equal(sliderKey('Home', 2, 0, 4, 0.1), 0);
  assert.equal(sliderKey('End', 2, 0, 4, 0.1), 4);
  assert.equal(sliderKey('a', 2, 0, 4, 0.1), undefined);
  assert.deepEqual(sliderTicks(0, 3), [0, 1, 2, 3]);
  assert.deepEqual(sliderTicks(0, 4), [0, 1, 2, 3, 4]);
  assert.deepEqual(sliderTicks(0, 100), [0, 25, 50, 75, 100]);
  assert.deepEqual(sliderTicks(-2, 5), [-2, 0, 2, 4, 5]);
  assert.equal(sliderFraction(5, 0, 4), 1);
}

// Amounts: Swiss grouping with the typographic apostrophe, a real minus, fixed decimals.
{
  assert.equal(formatAmount(1234567.5), '1’234’567.50');
  assert.equal(formatAmount(-84.6), '−84.60');
  assert.equal(formatAmount(24489, { decimals: 0, signed: true }), '+24’489');
  assert.equal(formatAmount(-0.001), '0.00', 'a negative zero shows no minus');
  assert.equal(formatAmount(0, { signed: true }), '0.00', 'zero gets no plus');
  assert.equal(formatAmount(Number.NaN), '–');
  assert.equal(formatAmount(1234.5, { locale: 'de-DE' }), '1.234,50');
  assert.equal(amountTone(10), 'positive');
  assert.equal(amountTone(-10), undefined);
  assert.equal(amountTone(10, { inPositive: false }), undefined);
  assert.ok(!/\d/.test(MASKED_AMOUNT));
}

// Typed numbers (Paket A): every keyboard's decimal mark, never a mark dropped silently.
{
  const { parseNumber, formatNumberInput, numberMarks } = core;
  const cases = [
    ["1'234.50", 1234.5], ['1’234.50', 1234.5], ['1234,50', 1234.5], ['1.234,50', 1234.5], ['1,234.50', 1234.5],
    ['12,5', 12.5], ['12500,50', 12500.5], ['1.234', 1.234], ['1,234', 1.234], ['1.234.567', 1234567],
    ['−84.60', -84.6], ['-3', -3], ['+3', 3], ['12.–', 12], ['CHF 120', 120], ['15 %', 15], ['.5', 0.5], ['5.', 5],
    ['1 234,5', 1234.5],
    // the controls review of the prototype (review-proto.md, finding 7)
    ['–20,00', -20], ['−12,50', -12.5], ['-12,50', -12.5], ['  84.60  ', 84.6], ['1,5', 1.5], [',5', 0.5],
    ["1'000'000", 1000000], ['1’000’000', 1000000], ['EUR 12,00', 12], ["CHF 1'234.50", 1234.5], ['12,00 €', 12],
    ['1.234,5', 1234.5], ['1,234.5', 1234.5], ['1 234,50', 1234.5], ['999999999999999', 999999999999999],
    ['0.000001', 0.000001],
  ];
  for (const [text, want] of cases) assert.equal(parseNumber(text), want, `de-CH ${text}`);
  assert.equal(parseNumber('1.234', 'de-DE'), 1234, 'de-DE: a point before three digits groups');
  assert.equal(parseNumber('12.5', 'de-DE'), 12.5, 'de-DE: a point before other digits is the decimal');
  assert.equal(parseNumber('1,234', 'en-US'), 1234);
  assert.equal(parseNumber('12,5', 'en-US'), 12.5, 'a German iPhone keyboard in an English app');
  for (const bad of ['', '  ', 'abc', '1.23.4', '1,2,3', '1.234,567.8', '1e5', '12a', '-', '.', '1,23,4.5',
    '1..2', '1,23,4', '1.2.3,4', '12 EUR 50', '1e3', '10000000000000000.01', '1234567890123456', '(12.00)', "1'23'4", '1234 567', '1’2345'])
    assert.equal(parseNumber(bad), undefined, `no number: ${JSON.stringify(bad)}`);
  assert.equal(formatNumberInput(12500.5, { decimals: 2 }), '12’500.50');
  assert.equal(formatNumberInput(12.345, { decimals: 2 }), '12.345', 'never rounds away a typed digit');
  assert.equal(formatNumberInput(1985, { grouping: false }), '1985', 'a year without a thousands mark');
  assert.equal(formatNumberInput(1985), '1’985');
  assert.equal(formatNumberInput(-1234.5), '-1’234.5');
  assert.equal(formatNumberInput(1234.5, { locale: 'de-DE', decimals: 2 }), '1.234,50');
  assert.equal(formatNumberInput(0.1 + 0.2), '0.3');
  for (const v of [12500.5, -84.6, 1234567.25, 0.05]) assert.equal(parseNumber(formatNumberInput(v, { decimals: 2 })), v, `round trip ${v}`);
  assert.equal(parseNumber(formatNumberInput(1234.5, { locale: 'de-DE' }), 'de-DE'), 1234.5);
  assert.deepEqual(numberMarks('de-CH'), { decimal: '.', group: '’' });
  // AmountField: two decimals at most, never rounded; "1.234" asks whether 1’234 was meant
  const { readAmount } = core;
  assert.deepEqual(readAmount(''), { state: 'empty' });
  assert.deepEqual(readAmount('  '), { state: 'empty' });
  assert.deepEqual(readAmount('1234,50'), { state: 'ok', value: 1234.5 });
  assert.deepEqual(readAmount('−84.60'), { state: 'ok', value: -84.6 });
  assert.deepEqual(readAmount('0.1'), { state: 'ok', value: 0.1 });
  assert.deepEqual(readAmount('12,345'), { state: 'ambiguous', whole: 12345 });
  assert.deepEqual(readAmount('1.234'), { state: 'ambiguous', whole: 1234 });
  assert.deepEqual(readAmount('-1.234'), { state: 'ambiguous', whole: -1234 });
  assert.deepEqual(readAmount('12.3456'), { state: 'decimals', value: 12.3456 });
  assert.deepEqual(readAmount('1’234.567'), { state: 'decimals', value: 1234.567 });
  assert.deepEqual(readAmount('abc'), { state: 'invalid' });
  assert.deepEqual(readAmount('12 EUR 50'), { state: 'invalid' });
  assert.deepEqual(readAmount('1.234', { decimals: 3 }), { state: 'ok', value: 1.234 });
  assert.deepEqual(readAmount('1,5', { decimals: 0 }), { state: 'decimals', value: 1.5 });
  assert.deepEqual(numberMarks('de-DE'), { decimal: ',', group: '.' });
}

// Brand API: only known keys with harmless values pass; applyBrand sets them on the element.
{
  const brand = sanitizeBrand({
    '--brand-core': ' #d9381e ',
    '--brand-soft': 'color-mix(in oklab, #d9381e 13%, #fff)',
    '--brand-font': "'Example Sans', system-ui, sans-serif",
    '--brand-text': 'red; } body { display: none',
    '--brand-page': 'url(https://evil.example.org/x.png)',
    '--brand-surface': '#fff /* x */',
    '--brand-partner': 'x'.repeat(241),
    '--brand-negative': 42,
    '--ds-row-height': '10px',
    color: 'red',
  });
  assert.deepEqual(brand, {
    '--brand-core': '#d9381e',
    '--brand-soft': 'color-mix(in oklab, #d9381e 13%, #fff)',
    '--brand-font': "'Example Sans', system-ui, sans-serif",
  });
  assert.deepEqual(sanitizeBrand({ '--brand-tabbar-style': 'docked' }), { '--brand-tabbar-style': 'docked' }, 'a platform picks the tab bar');
  assert.deepEqual(sanitizeBrand(null), {});
  assert.deepEqual(sanitizeBrand(['--brand-core']), {});
  assert.ok(BRAND_KEYS.includes('--brand-text-dark') && BRAND_KEYS.includes('--brand-font-numeric'));
  const set = new Map();
  const brandAttr = new Map();
  const root = { style: { setProperty: (k, v) => set.set(k, v) }, setAttribute: (k, v) => brandAttr.set(k, v), getAttribute: (k) => brandAttr.get(k) ?? null, removeAttribute() {} };
  assert.deepEqual(applyBrand({ '--brand-core': '#1f6feb', '--brand-text': 'expression(alert(1))' }, root), ['--brand-core']);
  assert.deepEqual([...set], [['--brand-core', '#1f6feb']]);
  assert.equal(brandAttr.get('data-brand'), 'custom', 'applyBrand writes data-brand (theme-color follows)');
  applyBrand({ name: 'shop', '--brand-core': '#1f6feb' }, root);
  assert.equal(brandAttr.get('data-brand'), 'shop', 'a name in the brand file becomes data-brand');
  // Presets: a brand's shape, list and density become data-ds-* on <html>; the standard removes it
  const attrs = new Map([['data-ds-list', 'grouped']]);
  const root2 = { style: { setProperty() {} }, setAttribute: (k, v) => attrs.set(k, v), getAttribute: (k) => attrs.get(k) ?? null, removeAttribute: (k) => attrs.delete(k) };
  applyBrand({ '--brand-shape': 'soft', '--brand-list': 'flat', '--brand-density': 'huge' }, root2);
  attrs.delete('data-brand');
  assert.deepEqual([...attrs], [['data-ds-shape', 'soft']]);
  // Round 2 presets: medium is the standard shape; --brand-surfaces (not the colour --brand-surface)
  // writes data-ds-surface; sel, accent2 and elevation by their own keys
  applyBrand({ '--brand-shape': 'medium', '--brand-surfaces': 'v2', '--brand-surface': '#ffffff', '--brand-sel': 'bar', '--brand-accent2': 'on', '--brand-elevation': 'raised' }, root2);
  attrs.delete('data-brand');
  assert.deepEqual(Object.fromEntries(attrs), { 'data-ds-surface': 'v2', 'data-ds-sel': 'bar', 'data-ds-accent2': 'on', 'data-ds-elevation': 'raised' });
}

// Breakpoints and the box-over-page lightness step (Kit and matrix check)
{
  const { BREAKPOINTS, breakpointOf, lightness, lightnessGap, BOX_GAP } = core;
  assert.deepEqual(BREAKPOINTS, { narrow: 360, tablet: 744, desk: 900, split: 1024, wide: 1240, xwide: 1600, huge: 1920, full: 2400 });
  assert.equal(breakpointOf(320), 'phone');
  assert.equal(breakpointOf(820), 'tablet');
  assert.equal(breakpointOf(1180), 'split');
  assert.equal(breakpointOf(1440), 'wide');
  assert.equal(Math.round(lightness('#ffffff')), 100);
  assert.equal(Math.round(lightness('#000000')), 0);
  assert.ok(lightnessGap('#ffffff', '#f2f3f6') >= BOX_GAP.light, 'white box on the default page');
  assert.ok(lightnessGap('#ffffff', '#f3f1ea') >= BOX_GAP.light, 'white box on the warm page');
  assert.ok(lightnessGap('#ffffff', '#f6f7f9') < BOX_GAP.light, 'the old default page was too close (owner, round 2)');
  assert.ok(lightnessGap('#1c1d22', '#0b0c0f') >= BOX_GAP.dark, 'dark box over the dark page');
  assert.ok(lightnessGap('#31312f', '#232321') >= BOX_GAP.dark, 'warm dark box');
  assert.ok(lightnessGap('#31312f', '#262624') < BOX_GAP.dark, 'the old warm dark pair was too close');
}

// Contrast: WCAG ratios and the palette promise of the docs (Paper, Finance, Omni in light).
{
  assert.deepEqual(parseColor('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(parseColor('rgb(0 0 0 / 50%)'), { r: 0, g: 0, b: 0, a: 0.5 });
  assert.equal(parseColor('nonsense'), null);
  assert.equal(toHex('rgba(31, 111, 235, 1)'), '#1f6feb');
  assert.equal(toHex('#abc'), '#aabbcc');
  assert.equal(toHex('rgb(0 0 0 / 50%)'), '#00000080');
  assert.equal(toHex('nonsense'), null);
  assert.ok(BRAND_KEYS.includes('--brand-data-1') && BRAND_KEYS.includes('--brand-data-8-text'), 'data slots are brand keys');
  assert.equal(sanitizeBrand({ '--brand-data-1': '#883f73' })['--brand-data-1'], '#883f73');
  assert.equal(Math.round(contrastRatio('#000', '#fff') * 10) / 10, 21);
  assert.equal(Math.round(contrastRatio('#fff', '#fff') * 10) / 10, 1);
  const page = '#f4f5f7';
  const brands = {
    paper: { core: '#d9381e', onCore: '#ffffff', text: '#b42a12', soft: '#fbe7e2', page, surface: '#fdfbf6' },
    finance: { core: '#1f6feb', onCore: '#ffffff', text: '#1557c9', soft: '#e3edfd', page, surface: '#ffffff' },
    omni: { core: '#e9a114', indicator: '#bf8200', onCore: '#1e1915', text: '#986100', soft: '#fcf1dc', page, surface: '#ffffff' },
  };
  for (const [name, p] of Object.entries(brands)) {
    const failed = checkPalette(p).filter((c) => !c.ok);
    assert.deepEqual(failed, [], `${name} palette`);
  }
  // A light core needs a darker text tone, dark glyphs and a darker indicator.
  const bad = checkPalette({ ...brands.omni, indicator: undefined, onCore: '#ffffff', text: '#e9a114' });
  assert.deepEqual(bad.filter((c) => !c.ok).map((c) => c.pair).sort(), ['indicator on page', 'indicator on surface', 'on-core on core', 'text on page', 'text on soft', 'text on surface']);
}

// Swipe: open past half the actions or on a flick, run the first action past the commit line,
// resist beyond the actions, nothing on a side without actions.
{
  const w = { startWidth: 80, endWidth: 160, rowWidth: 360 };
  assert.deepEqual(swipeRelease(-90, 0, w), { open: 'end', commit: null });
  assert.deepEqual(swipeRelease(-60, 0, w), { open: null, commit: null });
  assert.deepEqual(swipeRelease(-30, -0.8, w), { open: 'end', commit: null }, 'flick');
  assert.deepEqual(swipeRelease(-30, 0.8, w), { open: null, commit: null }, 'a flick back closes');
  assert.deepEqual(swipeRelease(-230, 0, w), { open: null, commit: 'end' });
  assert.deepEqual(swipeRelease(50, 0, w), { open: 'start', commit: null });
  assert.deepEqual(swipeRelease(50, 0, { ...w, startWidth: 0 }), { open: null, commit: null });
  assert.equal(swipeOffset(-100, w), -100);
  assert.equal(swipeOffset(-190, { startWidth: 80, endWidth: 160 }), -170, 'without the row width: resisting');
  assert.equal(swipeOffset(110, { startWidth: 80, endWidth: 160 }), 90);
  assert.equal(swipeOffset(40, { startWidth: 0, endWidth: 160 }), 0);
  // A full swipe (F167): the row follows the finger up to its width, armed past the commit line
  assert.equal(swipeOffset(-300, w), -300);
  assert.equal(swipeOffset(-500, w), -360);
  // Half the row, as in Mail (F170): 180 of 360
  assert.equal(SWIPE_COMMIT, 0.5);
  assert.equal(swipeArmed(-170, w), false);
  assert.equal(swipeArmed(-190, w), true);
  assert.equal(swipeArmed(230, { ...w, startWidth: 0 }), false);
  assert.deepEqual(swipeRelease(-190, 0, w), { open: null, commit: 'end' });
  assert.deepEqual(swipeRelease(-170, 0, w), { open: 'end', commit: null });
  // Actions wider than half the row (three on a narrow phone): pulling them fully out opens them,
  // only past their width does it commit
  // (and a finger's slip of 24 beyond them)
  const wide = { startWidth: 80, endWidth: 222, rowWidth: 320 };
  assert.equal(swipeCommitLine(222, 320), 246);
  assert.equal(swipeArmed(-200, wide), false);
  assert.deepEqual(swipeRelease(-222, 0, wide), { open: 'end', commit: null });
  assert.deepEqual(swipeRelease(-240, 0, wide), { open: 'end', commit: null }, 'a slip past the actions still opens');
  assert.equal(swipeArmed(-250, wide), true);
  assert.deepEqual(swipeRelease(-250, 0, wide), { open: null, commit: 'end' });
  // An explicit commit share still wins
  assert.equal(swipeArmed(-200, { ...w, commit: 0.6 }), false);
  assert.equal(swipeSettleMs(200, 0), 300);
  assert.equal(swipeSettleMs(200, 1), 200);
  assert.equal(swipeSettleMs(200, 5), 160);
}

// Popover placement: below and end-aligned, above when there is no room, inside the margins.
{
  const vp = { width: 390, height: 844 };
  assert.deepEqual(placeAt({ top: 100, left: 300, width: 44, height: 44 }, { width: 240, height: 200 }, vp), { top: 152, left: 104 });
  assert.deepEqual(placeAt({ top: 700, left: 20, width: 44, height: 44 }, { width: 240, height: 200 }, vp, { align: 'start' }), { top: 492, left: 20 });
  assert.deepEqual(placeAt({ top: 100, left: 0, width: 20, height: 20 }, { width: 240, height: 100 }, vp), { top: 128, left: 8 });
  assert.deepEqual(placeAt({ top: 10, left: 10, width: 20, height: 20 }, { width: 500, height: 1000 }, vp), { top: 8, left: 8 }, 'too big: pinned to the margin');
}

// The design check: raw look values in app code are found, tokens, brand files, foundation files
// and marked exceptions pass.
{
  const { checkCss, checkTs, scan, globToRegExp } = await import(pathToFileURL(resolve(source('design/design-check.mjs'))).href);
  const rules = (found) => found.map((f) => f.rule);

  assert.deepEqual(checkCss(`.a { padding: var(--ds-space-16); color: var(--ds-color-text); border-radius: var(--ds-radius-surface); margin: 0; z-index: 1; line-height: 1; transition: opacity var(--ds-duration-fast) var(--ds-ease-standard); }
@media (width >= 900px) { .a { width: 50%; } }
.b:hover { box-shadow: var(--ds-shadow-raised); }`), []);
  assert.deepEqual(rules(checkCss(`.a {
  color: #333;
  padding: 12px 16px;
  font-size: 0.875rem;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 20%);
  font-weight: 600;
  line-height: 1.4;
  transition: opacity 200ms;
  z-index: 50;
  backdrop-filter: blur(20px);
  background: linear-gradient(red, blue);
  --my-gap: 10px;
}`)), ['raw colour', 'raw length', 'raw length', 'raw length', 'raw colour', 'raw shadow', 'raw font weight', 'raw line height', 'raw duration', 'raw z-index', 'backdrop-filter (glass only in the design module)', 'raw colour', 'gradient', 'raw length']);
  assert.deepEqual(checkCss(`.a { mask-image: linear-gradient(black, transparent); }`), [], 'a mask gradient is a mechanism, not a look');
  assert.deepEqual(checkCss(`/* design-allow: the camera frame follows the sensor ratio */\n.a { padding: 13px; }`), []);
  assert.deepEqual(rules(checkCss(`.a { padding: 13px; } /* design-allow: trailing only covers this line */\n.b { padding: 14px; }`)), ['raw length']);
  assert.deepEqual(rules(checkCss(`/* design-allow: */\n.a { padding: 13px; }`)), ['raw length'], 'an empty reason does not count');
  assert.deepEqual(checkCss(`/* design-allow-file: printed A4 page, millimetre layout */\n.a { padding: 13px; color: #000; }`), []);

  assert.deepEqual(checkTs(`export const A = () => <div className="ds-row" style={{ '--ds-progress': 0.4 }} />;\nconst x = 'Kontostand #1';`), []);
  assert.deepEqual(rules(checkTs(`const a = '#ff0000';
const b = { padding: 12 };
const c = <div className="p-[13px] bg-blue-500 rounded-lg" />;
const d = 'rgb(1, 2, 3)';
const e = { backdropFilter: 'blur(4px)' };`)), ['raw colour', 'inline style value', 'tailwind arbitrary value', 'tailwind palette colour', 'tailwind look scale', 'raw colour', 'backdrop-filter (glass only in the design module)']);
  assert.deepEqual(checkTs(`// design-allow: chart library needs a literal series colour\nconst series = '#1f6feb';`), []);
  assert.deepEqual(checkTs(`const c = <div className="ds-row" style={{ boxShadow: 'var(--ring-blue-500)' }} />;`), [], 'a custom property is not a Tailwind class');

  assert.ok(globToRegExp('src/foundation/**').test('src/foundation/design.css'));
  assert.ok(globToRegExp('src/brand/**').test('src/brand/omni.css'));
  assert.ok(!globToRegExp('src/*.css').test('src/a/b.css'));

  const root = mkdtempSync(join(tmpdir(), 'design-check-'));
  try {
    mkdirSync(join(root, 'src/foundation'), { recursive: true });
    mkdirSync(join(root, 'src/legacy'), { recursive: true });
    writeFileSync(join(root, 'src/foundation/design.css'), '.x { color: #fff; }');
    writeFileSync(join(root, 'src/brand.css'), ':root { --brand-core: #d9381e; --ds-ichip-size: var(--ds-ichip-size-md); }');
    writeFileSync(join(root, 'src/app.css'), '.ok { gap: var(--ds-space-8); }\n.bad { gap: 6px; }');
    writeFileSync(join(root, 'src/legacy/old.css'), '.old { color: #123456; }');
    writeFileSync(join(root, 'src/App.test.tsx'), "const c = '#ffffff';");
    writeFileSync(join(root, 'package.json'), JSON.stringify({ designCheck: { allow: ['src/legacy/**'] } }));
    const found = scan({ root, allow: ['src/legacy/**'] });
    assert.deepEqual(found.map((f) => `${f.file}:${f.line}:${f.rule}`), ['src/app.css:2:raw length']);
    assert.equal(scan({ root }).length, 2, 'without the allow glob the legacy file counts');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// The codemod (scripts/design-codemod.mjs): raw values onto the nearest token step, scales read
// from the token file; colours, shadows and allowed lines stay; a zero in min() keeps a unit.
{
  const { readFileSync } = await import('node:fs');
  const { readScales, convertCss } = await import(pathToFileURL(resolve(source('design/design-codemod.mjs'))).href);
  const scales = readScales(readFileSync(resolve(source('design/tokens.css')), 'utf8'));
  const input = [
    '.a { padding: 12px 15px; margin-top: -8px; font-size: 15.5px; font-weight: 650; z-index: 3; }',
    '.b { width: 19px; height: 68px; border-radius: 11px; border: 1px solid #ddd; transition: opacity 0.2s ease; }',
    '.c { line-height: 1.2; letter-spacing: -0.02em; inset: min(0px, calc((100% - 44px) / 2)); }',
    '.d { color: #123456; box-shadow: 0 1px 2px rgba(0,0,0,.1); }',
    '.f { transition: transform 300ms cubic-bezier(0.2, 0, 0, 1); gap: 0; }',
    '.g { padding: 1px 3px; margin: 2px; border-radius: 2px; border-top-left-radius: 14px; }',
    '.e { width: 13px; } /* design-allow: a printed page */',
  ].join('\n');
  const { css, changes, kept } = convertCss(scales, input);
  const out = css.split('\n');
  assert.equal(out[0], '.a { padding: var(--ds-space-12) var(--ds-space-16); margin-top: calc(-1 * var(--ds-space-8)); font-size: var(--ds-type-16); font-weight: var(--ds-weight-semibold); z-index: var(--ds-z-above); }');
  assert.equal(out[1], '.b { width: var(--ds-size-19); height: var(--ds-size-68); border-radius: var(--ds-radius-surface); border: var(--ds-border-1) solid #ddd; transition: opacity var(--ds-duration-effects) ease; }');
  assert.equal(out[2], '.c { line-height: var(--ds-leading-snug); letter-spacing: var(--ds-tracking-title); inset: min(var(--ds-space-0), calc((100% - var(--ds-size-44)) / 2)); }');
  assert.equal(out[3], input.split('\n')[3], 'colours and shadows stay for a person');
  assert.equal(out[6], input.split('\n')[6], 'a design-allow line stays');
  assert.equal(out[4], '.f { transition: transform var(--ds-duration-slow) var(--ds-ease-standard); gap: 0; }');
  assert.ok(changes.length >= 12 && changes.every((c) => c.line && c.from && c.to));
  // No near step (1 or 3 px of spacing, a 2 or 14 px radius): the value stays and is reported
  assert.equal(out[5], '.g { padding: 1px 3px; margin: var(--ds-space-2); border-radius: 2px; border-top-left-radius: 14px; }');
  assert.deepEqual(kept.map((k) => `${k.line} ${k.prop} ${k.value}`), ['6 padding 1px', '6 padding 3px', '6 border-radius 2px', '6 border-top-left-radius 14px']);
}
