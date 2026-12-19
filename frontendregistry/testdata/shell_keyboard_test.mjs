// The keyboard decision of pwa-shell (viewport.ts, argv[2]) in Node with React stubbed: which
// elements take typing, and that focus alone never hides the nav without the visible height
// shrinking by a keyboard's height. Started by TestShellKeyboard; exits non-zero on failure.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { siblingSource } from './ts.mjs';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'react') return { url: 'stub:react', shortCircuit: true };
    if (specifier.startsWith('.') && specifier.endsWith('.js') && context.parentURL?.startsWith('file:')) {
      const sibling = siblingSource(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (sibling) return { url: pathToFileURL(sibling).href, shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === 'stub:react') return { format: 'module', source: 'export const useEffect = () => {}; export const useState = (v) => [v, () => {}];', shortCircuit: true };
    return next(url, context);
  },
});

class HTMLElement {
  constructor(attrs = {}) { Object.assign(this, { isContentEditable: false, readOnly: false, disabled: false }, attrs); this.attrs = attrs.attrs ?? {}; }
  getAttribute(name) { return this.attrs[name] ?? null; }
}
class HTMLInputElement extends HTMLElement { constructor(attrs) { super({ type: 'text', ...attrs }); } }
class HTMLTextAreaElement extends HTMLElement {}
Object.assign(globalThis, { HTMLElement, HTMLInputElement, HTMLTextAreaElement });

const { takesTyping, keyboardIsOpen, documentNeedsReset, KEYBOARD_MIN_HEIGHT } = await import(pathToFileURL(process.argv[2]).href);

// takesTyping
assert.equal(takesTyping(null), false);
assert.equal(takesTyping(new HTMLElement()), false, 'a plain element');
assert.equal(takesTyping(new HTMLElement({ isContentEditable: true })), true, 'contenteditable');
for (const type of ['text', 'search', 'email', 'url', 'tel', 'password', 'number']) {
  assert.equal(takesTyping(new HTMLInputElement({ type })), true, `input type=${type}`);
}
for (const type of ['checkbox', 'radio', 'range', 'date', 'time', 'color', 'file', 'button', 'submit']) {
  assert.equal(takesTyping(new HTMLInputElement({ type })), false, `input type=${type} opens no keyboard`);
}
assert.equal(takesTyping(new HTMLInputElement({ readOnly: true })), false, 'read-only input');
assert.equal(takesTyping(new HTMLInputElement({ disabled: true })), false, 'disabled input');
assert.equal(takesTyping(new HTMLInputElement({ attrs: { inputmode: 'none' } })), false, 'inputmode=none');
assert.equal(takesTyping(new HTMLTextAreaElement()), true, 'textarea');
assert.equal(takesTyping(new HTMLTextAreaElement({ readOnly: true })), false, 'read-only textarea');

// keyboardIsOpen
const base = { typing: true, baseline: 844 };
assert.equal(keyboardIsOpen({ ...base, height: 844 }), false, 'focus without a keyboard (focus() without a gesture, resumed app, keyboard dismissed)');
assert.equal(keyboardIsOpen({ ...base, height: 844 - 80 }), false, "Safari's toolbar is no keyboard");
assert.equal(keyboardIsOpen({ ...base, height: 844 - KEYBOARD_MIN_HEIGHT }), true, 'at the threshold');
assert.equal(keyboardIsOpen({ ...base, height: 500 }), true, 'an iPhone keyboard');
assert.equal(keyboardIsOpen({ ...base, typing: false, height: 500 }), false, 'no typing field, no keyboard (a pinch zoom, a picker)');
assert.equal(keyboardIsOpen({ typing: true, height: 0, baseline: 0, noViewport: true, coarse: true }), true, 'no visualViewport: touch focus decides');
assert.equal(keyboardIsOpen({ typing: true, height: 0, baseline: 0, noViewport: true, coarse: false }), false, 'no visualViewport on desktop');

// documentNeedsReset
assert.equal(documentNeedsReset({ open: false, scrollY: 0 }), false, 'document at the top');
assert.equal(documentNeedsReset({ open: false, scrollY: 62 }), true, 'left scrolled after the keyboard closed: top bar gone, gap under the nav');
assert.equal(documentNeedsReset({ open: false, scrollY: 0.4 }), false, 'sub-pixel rounding');
assert.equal(documentNeedsReset({ open: true, scrollY: 120 }), false, 'keyboard up: the offset belongs to iOS');

console.log('shell keyboard ok');
