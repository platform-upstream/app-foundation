// Stylelint rules of the design language (app-foundation registry module `design`). Registry-owned:
// do not edit in an application; `frontend-registry check` fails on any change. The same checks as
// design-check.mjs, reported where the value stands while it is written, plus tokens the module
// does not define and fixed layers.
//
// stylelint.config.mjs of an app (`pnpm add -D stylelint`):
//
//   import stylelint from 'stylelint';
//   import design from './scripts/stylelint-design.mjs';
//   export default {
//     ignoreFiles: ['src/foundation/**', 'src/brand.css', 'src/brand/**', 'dist/**'],
//     plugins: design(stylelint),
//     rules: design.recommended,
//   };
//
// `design/undefined-token` reads the module's tokens from src/foundation/design-tokens.css (option
// `tokens`: another path relative to the working directory).
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkCss, checkUndefinedTokens, definedTokens } from './design-check.mjs';

/** id → { level, message, fix, rules }. */
export const RULES = {
  'tokens-only': { level: 'error', message: 'design-check: {rule}: {text}', fix: 'a --ds-* token (docs: Foundations, Tokens) or design-allow: <reason>', rules: ['tokens.only'] },
  'undefined-token': { level: 'error', message: 'Undefined token {text}: the browser drops the whole declaration.', fix: 'a token the module defines (tokens-index.json)', rules: ['tokens.defined'] },
  'no-fixed-layer': { level: 'warn', message: 'position: fixed in app CSS: an ancestor with a transform keeps it under the shell. Use a <dialog> (Sheet) or a portal with --ds-z-overlay.', fix: 'Sheet / useSheet or a body portal with --ds-z-overlay', rules: ['layers.no-fixed'] },
};

const PREFIX = 'design';

/** The stylelint plugins; pass the stylelint module of the app. */
export default function design(stylelint) {
  const { createPlugin, utils } = stylelint;
  const make = (id, check) => {
    const ruleName = `${PREFIX}/${id}`;
    const messages = utils.ruleMessages(ruleName, { m: (rule, text) => RULES[id].message.replace('{rule}', rule).replace('{text}', text) });
    const fn = (primary, options = {}) => (root, result) => {
      if (!primary) return;
      // The report stands at the node nearest the finding's line (a declaration or its rule)
      check(root, options, (node, rule, text) => {
        utils.report({ ruleName, result, node, message: messages.m(rule, text) });
      });
    };
    fn.ruleName = ruleName;
    fn.messages = messages;
    fn.meta = { url: 'https://platform-upstream.github.io/app-foundation/foundations/tokens/' };
    return createPlugin(ruleName, fn);
  };
  /** The node nearest a line (for the report's place). */
  const nodeAt = (root, line) => {
    let best = root;
    root.walk((n) => { if (n.source?.start?.line <= line && n.source?.end?.line >= line) best = n; });
    return best;
  };
  let defined = null;
  return [
    make('tokens-only', (root, _o, report) => {
      for (const f of checkCss(root.toString())) report(nodeAt(root, f.line), f.rule, f.text);
    }),
    make('undefined-token', (root, options, report) => {
      if (!defined) {
        const file = resolve(options.tokens ?? 'src/foundation/design-tokens.css');
        defined = existsSync(file) ? definedTokens(readFileSync(file, 'utf8')) : new Set();
      }
      if (!defined.has('--ds-color-text')) return;
      const own = definedTokens(root.toString(), new Set(defined));
      for (const f of checkUndefinedTokens(root.toString(), own, 'css')) report(nodeAt(root, f.line), f.rule, f.text);
    }),
    make('no-fixed-layer', (root, _o, report) => {
      root.walkDecls('position', (d) => { if (d.value.trim() === 'fixed' && !/design-allow:/.test(String(d.prev()?.text ?? '') + String(d.next()?.text ?? ''))) report(d, 'position', 'fixed'); });
    }),
  ];
}

design.recommended = Object.fromEntries(Object.entries(RULES).map(([id, r]) => [`${PREFIX}/${id}`, r.level === 'warn' ? [true, { severity: 'warning' }] : true]));
