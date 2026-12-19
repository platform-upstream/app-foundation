// ESLint rules of the design language (app-foundation registry module `design`). Registry-owned:
// do not edit in an application; `frontend-registry check` fails on any change. Feedback for
// people and agents while they write UI: the module's components instead of raw controls, valid
// icon names, no `type="number"`, one main action, and the raw look values of design-check.
//
// eslint.config.mjs of an app (ESLint 9+, flat config; `pnpm add -D eslint @typescript-eslint/parser`):
//
//   import tsParser from '@typescript-eslint/parser';
//   import design from './scripts/eslint-design.mjs';
//   export default [
//     { ignores: ['dist/**', 'src/foundation/**', 'e2e/foundation/**'] },
//     { files: ['src/**/*.{ts,tsx}'], languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
//       plugins: { design }, rules: design.configs.recommended.rules },
//   ];
//
// Own icon names (registerIcons): `'design/icon-name': ['error', { extra: ['myGlyph'] }]`.
// The rule ids, messages and fixes are listed in RULES (the docs and the MCP server read them).
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkTs } from './design-check.mjs';

/** id → { level, message, fix, rules: ids of the usage rules it checks }. */
export const RULES = {
  'no-raw-input': { level: 'error', message: 'Raw <input type="{{type}}">: use {{use}}.', fix: 'Field (text, email …), AmountField, Search, Slider, Row check/toggle, SwitchButton or Group choice from ./foundation/Design.js; CheckboxField, RadioGroupField, DatePicker from ./foundation/DesignForm.js', rules: ['field.kit-only'] },
  'no-raw-select': { level: 'error', message: 'Raw <select>: use Select (native, short lists) or SelectField with a ListSheet.', fix: 'Select or SelectField + ListSheet', rules: ['select.kit-only'] },
  'no-raw-textarea': { level: 'error', message: 'Raw <textarea>: use TextArea (label, help, error).', fix: 'TextArea', rules: ['field.kit-only'] },
  'no-number-input': { level: 'error', message: 'type="number" loses the decimal comma on a German iPhone: use AmountField (money) or NumberField, or inputMode="decimal" read with parseNumber (de-CH: comma, point, apostrophe).', fix: 'AmountField or NumberField (or inputMode="decimal" with parseNumber)', rules: ['field.no-number'] },
  'no-date-field': { level: 'warn', message: 'Field type="{{type}}" is the browser\'s own date input (no German error for min/max, no quick picks, a wheel on the iPhone): use DatePicker, or DateField without a calendar.', fix: 'DatePicker / DateField / DateRangePicker from ./foundation/DesignForm.js', rules: ['date.picker'] },
  'no-raw-button': { level: 'warn', message: 'Raw <button>: use Button, IconButton, TextAction or SwitchButton.', fix: 'Button / IconButton / TextAction', rules: ['button.words'] },
  'no-raw-dialog': { level: 'warn', message: 'Own <dialog>: use Sheet, ListSheet or Lightbox (focus, scroll lock, Escape, drag to close).', fix: 'Sheet / ListSheet / Lightbox', rules: ['sheet.module-only'] },
  'no-raw-table': { level: 'warn', message: 'Raw <table>: use Table (fixed columns, sticky head, row hover, reach on small widths).', fix: 'Table', rules: ['table.module-only'] },
  'icon-name': { level: 'error', message: 'Unknown icon "{{name}}": not in design-icons.ts.', fix: 'a name from icons.json, or registerIcons for an own glyph (then list it in the rule\'s extra option)', rules: ['icon.known-names'] },
  'one-primary': { level: 'warn', message: 'A second filled main action (variant="{{variant}}") beside another: one primary per region.', fix: 'secondary, quiet or text for the other actions', rules: ['button.one-primary'] },
  'no-alert': { level: 'warn', message: '{{name}}() blocks the page: use a Sheet to confirm or toast() to report.', fix: 'Sheet / toast()', rules: ['feedback.no-alert'] },
  'tokens-only': { level: 'error', message: 'design-check: {{rule}}: {{text}}', fix: 'a --ds-* token (docs: Foundations, Tokens) or design-allow: <reason>', rules: ['tokens.only'] },
};

const INPUT_USE = {
  checkbox: 'CheckboxField, Row check, Row toggle or SwitchButton', radio: 'RadioGroupField, Group choice with Row option, Segment or ChoiceCards',
  range: 'Slider', search: 'Search', number: 'AmountField or NumberField', date: 'DatePicker or DateField', hidden: null, file: null, submit: 'Button type="submit"', button: 'Button',
};

function loadIconNames() {
  for (const rel of ['../src/foundation/design-icons.ts', './icons.ts', './design-icons.ts']) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    if (!existsSync(file)) continue;
    const block = /export const ICONS = \{([\s\S]*?)\n\} as const;/.exec(readFileSync(file, 'utf8'));
    if (block) return new Set([...block[1].matchAll(/^\s{2}(\w+):/gm)].map((m) => m[1]));
  }
  return null;
}
const ICON_NAMES = loadIconNames();

const nameOf = (node) => (node.name?.type === 'JSXIdentifier' ? node.name.name : node.name?.type === 'JSXMemberExpression' ? node.name.property.name : null);
const attr = (node, name) => node.attributes.find((a) => a.type === 'JSXAttribute' && a.name?.name === name);
/** A string the attribute holds literally (`x="a"`, `x={'a'}`, `x={`a`}`), else undefined. */
function literal(a) {
  if (!a?.value) return undefined;
  if (a.value.type === 'Literal') return String(a.value.value);
  if (a.value.type === 'JSXExpressionContainer') {
    const e = a.value.expression;
    if (e.type === 'Literal' && typeof e.value === 'string') return e.value;
    if (e.type === 'TemplateLiteral' && e.expressions.length === 0) return e.quasis[0].value.cooked;
  }
  return undefined;
}

function rule(id, create) {
  const meta = RULES[id];
  return { meta: { type: 'suggestion', docs: { description: meta.fix }, messages: { m: meta.message }, schema: id === 'icon-name' ? [{ type: 'object', properties: { extra: { type: 'array', items: { type: 'string' } } }, additionalProperties: false }] : [] }, create };
}

const rules = {
  'no-raw-input': rule('no-raw-input', (ctx) => ({
    JSXOpeningElement(node) {
      if (nameOf(node) !== 'input') return;
      const type = (literal(attr(node, 'type')) ?? 'text').toLowerCase();
      if (type === 'number') return; // no-number-input reports it
      const use = type in INPUT_USE ? INPUT_USE[type] : 'Field';
      if (use) ctx.report({ node, messageId: 'm', data: { type, use } });
    },
  })),
  'no-raw-select': rule('no-raw-select', (ctx) => ({ JSXOpeningElement(node) { if (nameOf(node) === 'select') ctx.report({ node, messageId: 'm' }); } })),
  'no-raw-textarea': rule('no-raw-textarea', (ctx) => ({ JSXOpeningElement(node) { if (nameOf(node) === 'textarea') ctx.report({ node, messageId: 'm' }); } })),
  'no-number-input': rule('no-number-input', (ctx) => ({
    JSXOpeningElement(node) {
      const t = attr(node, 'type');
      if (literal(t)?.toLowerCase() === 'number') ctx.report({ node: t, messageId: 'm' });
    },
  })),
  'no-date-field': rule('no-date-field', (ctx) => ({
    JSXOpeningElement(node) {
      if (nameOf(node) !== 'Field') return;
      const t = attr(node, 'type');
      const type = literal(t)?.toLowerCase();
      if (type === 'date' || type === 'datetime-local') ctx.report({ node: t, messageId: 'm', data: { type } });
    },
  })),
  'no-raw-button': rule('no-raw-button', (ctx) => ({ JSXOpeningElement(node) { if (nameOf(node) === 'button') ctx.report({ node, messageId: 'm' }); } })),
  'no-raw-dialog': rule('no-raw-dialog', (ctx) => ({ JSXOpeningElement(node) { if (nameOf(node) === 'dialog') ctx.report({ node, messageId: 'm' }); } })),
  'no-raw-table': rule('no-raw-table', (ctx) => ({ JSXOpeningElement(node) { if (nameOf(node) === 'table') ctx.report({ node, messageId: 'm' }); } })),
  'icon-name': rule('icon-name', (ctx) => {
    const extra = new Set(ctx.options[0]?.extra ?? []);
    const check = (a) => {
      const v = literal(a);
      if (v === undefined || !ICON_NAMES || ICON_NAMES.has(v) || extra.has(v)) return;
      ctx.report({ node: a, messageId: 'm', data: { name: v } });
    };
    return {
      JSXOpeningElement(node) {
        const n = nameOf(node);
        if (n === 'Icon') check(attr(node, 'name'));
        if (n && /^[A-Z]/.test(n)) check(attr(node, 'icon'));
      },
      // { icon: 'plus' } in item arrays (TabBar items, menu entries, tiles)
      Property(node) {
        if (node.key?.name !== 'icon' && node.key?.value !== 'icon') return;
        if (node.value.type !== 'Literal' || typeof node.value.value !== 'string' || !ICON_NAMES || ICON_NAMES.has(node.value.value) || extra.has(node.value.value)) return;
        ctx.report({ node: node.value, messageId: 'm', data: { name: node.value.value } });
      },
    };
  }),
  'one-primary': rule('one-primary', (ctx) => {
    const filled = new Set(['primary', 'ink', 'tinted']);
    return {
      JSXElement(node) {
        const kids = node.children.filter((c) => c.type === 'JSXElement' && ['Button', 'ButtonLink'].includes(nameOf(c.openingElement)));
        const main = kids.filter((c) => filled.has(literal(attr(c.openingElement, 'variant')) ?? ''));
        for (const extra of main.slice(1)) ctx.report({ node: extra.openingElement, messageId: 'm', data: { variant: literal(attr(extra.openingElement, 'variant')) } });
      },
    };
  }),
  'no-alert': rule('no-alert', (ctx) => ({
    CallExpression(node) {
      const c = node.callee;
      const name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && c.object.type === 'Identifier' && ['window', 'globalThis'].includes(c.object.name) ? c.property.name : null;
      if (name && ['alert', 'confirm', 'prompt'].includes(name)) ctx.report({ node, messageId: 'm', data: { name } });
    },
  })),
  'tokens-only': rule('tokens-only', (ctx) => ({
    'Program:exit'() {
      const source = ctx.sourceCode ?? ctx.getSourceCode();
      for (const f of checkTs(source.text)) {
        ctx.report({ loc: { start: { line: f.line, column: 0 }, end: { line: f.line, column: source.lines[f.line - 1]?.length ?? 0 } }, messageId: 'm', data: { rule: f.rule, text: f.text } });
      }
    },
  })),
};

const plugin = {
  meta: { name: 'design', version: '1' },
  rules,
  configs: {
    recommended: { rules: Object.fromEntries(Object.entries(RULES).map(([id, r]) => [`design/${id}`, r.level])) },
  },
};

export default plugin;
