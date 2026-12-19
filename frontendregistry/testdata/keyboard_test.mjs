// Module `keyboard`: the geometry that keeps a focused field above the soft keyboard (revealOffset,
// keyboardInset) and revealField on a small fake DOM: a field at the bottom of a scroller, inside a
// sheet body inside a dialog, with a label region, scroll-padding and a too-tall textarea.
// Started by TestFrontendModuleLogic; the browser run is examples/design-lab/e2e/keyboard.spec.ts.
import assert from 'node:assert/strict';
import { load } from './ts.mjs';

const { revealOffset, keyboardInset, revealField, REVEAL_MARGIN, REVEAL_POSITION } = await load('keyboard/keyboard.ts');

// revealOffset: nothing while the target sits inside with the margin; otherwise to the upper
// middle: a third of the free room above it (never less than the margin).
const visible = { top: 100, bottom: 500 }; // room 400
const M = REVEAL_MARGIN;
const third = (height) => Math.max(M, (400 - height) * REVEAL_POSITION);
assert.equal(revealOffset({ top: 200, bottom: 244 }, visible), 0, 'inside: nothing');
assert.equal(revealOffset({ top: 100 + M, bottom: 500 - M }, visible), 0, 'exactly within the margins: nothing');
assert.equal(revealOffset({ top: 600, bottom: 644 }, visible), 600 - (100 + third(44)), 'under the keyboard: to the upper middle');
assert.equal(revealOffset({ top: 480, bottom: 524 }, visible), 480 - (100 + third(44)), 'half under the keyboard (the accessory bar)');
assert.equal(revealOffset({ top: 470, bottom: 490 }, visible), 470 - (100 + third(20)), 'inside but in the margin over the keyboard');
assert.equal(revealOffset({ top: 40, bottom: 84 }, visible), 40 - (100 + third(44)), 'above the visible part: down to the upper middle');
assert.equal(revealOffset({ top: 50, bottom: 700 }, visible), 50 - 100, 'taller than the room: its top at the top');
assert.equal(revealOffset({ top: 600, bottom: 1100 }, visible), 500, 'taller, below: its top at the top');
assert.equal(revealOffset({ top: 600, bottom: 980 }, visible), 600 - (100 + 10), 'nearly as tall: the margin shrinks to half the rest');
assert.equal(revealOffset({ top: 600, bottom: 644 }, { top: 300, bottom: 300 }), 0, 'no room: leave it');
{
  const at = 600 - revealOffset({ top: 600, bottom: 690 }, visible);
  assert.ok(at - 100 >= M && 500 - (at + 90) >= 2 * (at - 100) - 1, `upper middle: twice the room below as above (${at})`);
}

// keyboardInset: the fixed viewport's bottom (844) minus the visible bottom.
assert.equal(keyboardInset(844, 0, 844), 0, 'no keyboard');
assert.equal(keyboardInset(844, 0, 508), 336, 'iPhone keyboard, page not panned');
assert.equal(keyboardInset(844, 120, 508), 216, 'Safari panned the page by 120');
assert.equal(keyboardInset(844, 400, 508), 0, 'never negative');

// revealField on a fake DOM: boxes in page coordinates, scrollTop moves the content.
class El {
  constructor({ top = 0, height = 0, parent = null, overflow = 'visible', scrollHeight = 0, clientHeight = height, paddingTop = '0px', paddingBottom = '0px', tag = 'div', reveal = false } = {}) {
    Object.assign(this, { ownTop: top, height, parentElement: parent, overflow, scrollHeight, clientHeight, paddingTop, paddingBottom, tagName: tag.toUpperCase(), reveal });
    this.clientTop = 0;
    this._scrollTop = 0;
  }
  get scrollTop() { return this._scrollTop; }
  set scrollTop(v) { this._scrollTop = Math.max(0, Math.min(v, Math.max(0, this.scrollHeight - this.clientHeight))); }
  /** Client top: own offset minus every scrolled ancestor's scrollTop. */
  getBoundingClientRect() {
    let top = this.ownTop;
    for (let p = this.parentElement; p; p = p.parentElement) top -= p._scrollTop ?? 0;
    return { top, bottom: top + this.height };
  }
  closest(selector) {
    for (let node = this; node; node = node.parentElement) {
      if (selector.includes('[data-keyboard-reveal]') && node.reveal) return node;
      if (selector.includes('label') && node.tagName === 'LABEL') return node;
    }
    return null;
  }
}
const body = new El({ tag: 'body' });
const documentElement = new El({ tag: 'html' });
body.parentElement = documentElement;
globalThis.document = { body, documentElement };
globalThis.getComputedStyle = (el) => ({ overflowY: el.overflow, scrollPaddingTop: el.paddingTop, scrollPaddingBottom: el.paddingBottom });

// A page: the keyboard leaves 0..508 visible, the shell has shrunk <main> (from 100) to end there;
// it scrolls 2000 px of content.
{
  const main = new El({ top: 100, height: 408, parent: body, overflow: 'auto', scrollHeight: 2000 });
  const fieldBox = new El({ top: 1500, height: 90, parent: main, reveal: true }); // label, field, help
  const input = new El({ top: 1530, height: 44, parent: fieldBox, tag: 'input' });
  revealField(input, { top: 0, bottom: 508 });
  const box = fieldBox.getBoundingClientRect();
  assert.ok(box.top >= 100 + REVEAL_MARGIN && box.bottom <= 508 - REVEAL_MARGIN, `page: label and field above the keyboard: ${JSON.stringify(box)}`);
  assert.equal(Math.round(box.top), Math.round(100 + (408 - 90) / 3), 'in the upper middle of what is visible of main');
  const before = main.scrollTop;
  revealField(input, { top: 0, bottom: 508 });
  assert.equal(main.scrollTop, before, 'a second reveal does nothing');
}

// The last field of a long page: the scroller cannot scroll past its end, the field still ends up
// inside once the shell has shrunk <main> to the visible height (here: main ends at 508).
{
  const main = new El({ top: 100, height: 408, parent: body, overflow: 'auto', scrollHeight: 2000 });
  const input = new El({ top: 100 + 2000 - 60, height: 44, parent: main, tag: 'input' });
  revealField(input, { top: 0, bottom: 508 });
  const r = input.getBoundingClientRect();
  assert.ok(r.bottom <= 508, `last field above the keyboard: ${JSON.stringify(r)}`);
  assert.equal(main.scrollTop, 2000 - 408, 'scrolled to the end');
}

// A sheet: dialog (not a scroller) > body scroller with scroll-padding for a sticky search head.
// Safari panned the page by 120: the visible band is 120..628.
{
  const dialog = new El({ top: 140, height: 488, parent: body, overflow: 'hidden', tag: 'dialog' });
  const sheetBody = new El({ top: 220, height: 340, parent: dialog, overflow: 'auto', scrollHeight: 1400, paddingTop: '56px' });
  const label = new El({ top: 220 + 1300, height: 80, parent: sheetBody, tag: 'label' });
  const input = new El({ top: 220 + 1330, height: 44, parent: label, tag: 'input' });
  revealField(input, { top: 120, bottom: 628 });
  const r = label.getBoundingClientRect();
  assert.ok(r.top >= 220 + 56 && r.bottom <= 560, `sheet: label and field inside the body: ${JSON.stringify(r)}`);
  // Scrolled up again to the top: a field under the sticky head comes down below the padding.
  sheetBody.scrollTop = 0;
  const top = new El({ top: 220 + 200, height: 44, parent: sheetBody, tag: 'input' });
  sheetBody.scrollTop = 300;
  revealField(top, { top: 120, bottom: 628 });
  const area = { top: 220 + 56, bottom: 560 };
  assert.equal(Math.round(top.getBoundingClientRect().top), Math.round(area.top + (area.bottom - area.top - 44) / 3), 'not under the sticky head (scroll-padding-top)');
}

// A textarea taller than the visible part: its top (the caret of a new text) at the top.
{
  const main = new El({ top: 100, height: 408, parent: body, overflow: 'auto', scrollHeight: 3000 });
  const area = new El({ top: 1500, height: 600, parent: main, tag: 'textarea' });
  revealField(area, { top: 0, bottom: 508 });
  assert.equal(Math.round(area.getBoundingClientRect().top), 100, 'its top at the top of main');
}

// A region taller than the room: the field alone is revealed.
{
  const main = new El({ top: 0, height: 300, parent: body, overflow: 'auto', scrollHeight: 3000 });
  const region = new El({ top: 1000, height: 400, parent: main, reveal: true });
  const input = new El({ top: 1300, height: 44, parent: region, tag: 'input' });
  revealField(input, { top: 0, bottom: 300 });
  const r = input.getBoundingClientRect();
  assert.ok(r.top >= 0 && r.bottom <= 300, `the field itself: ${JSON.stringify(r)}`);
}

// A plain page without the shell: the document scrolls (window.scrollBy); a locked one does not.
{
  const scrolled = [];
  globalThis.window = { scrollBy: (x, y) => scrolled.push(y) };
  const root = new El({ tag: 'html', scrollHeight: 3000, clientHeight: 844 });
  const page = new El({ tag: 'body' });
  page.parentElement = root;
  globalThis.document = { body: page, documentElement: root, scrollingElement: root };
  const input = new El({ top: 700, height: 44, parent: page, tag: 'input' });
  revealField(input, { top: 0, bottom: 440 });
  assert.equal(scrolled.length, 1, 'the document scrolled once');
  assert.equal(Math.round(scrolled[0]), Math.round(700 - (440 - 44) / 3), 'to the upper middle');
  root.overflow = 'hidden';
  revealField(input, { top: 0, bottom: 440 });
  assert.equal(scrolled.length, 1, 'a locked document (shell, scroll lock) is left alone');
}

console.log('keyboard ok');
