// ESLint parser for .ts and .tsx on oxc-parser: the TypeScript-ESTree tree @typescript-eslint/parser
// gives, without the `typescript` package (that parser needs its old JS API, TypeScript < 6.1).
// Enough for rules that read the tree, the text and the comments, as eslint-design.mjs does;
// there are no tokens and no type information, so no rule may ask for them.
import { parseSync, visitorKeys } from 'oxc-parser';

export const meta = { name: 'design-oxc-parser', version: '1' };

export function parseForESLint(code, { filePath = 'input.tsx' } = {}) {
  const { program, comments, errors } = parseSync(filePath, code, { astType: 'ts', range: true, preserveParens: false });

  const starts = [0];
  for (const m of code.matchAll(/\r\n|[\n\r\u2028\u2029]/g)) starts.push(m.index + m[0].length);
  const position = (offset) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return { line: lo + 1, column: offset - starts[lo] };
  };

  // oxc recovers from errors; for ESLint a file that does not parse is an error at its place
  if (errors.length) {
    const { line, column } = position(errors[0].labels[0]?.start ?? 0);
    throw Object.assign(new SyntaxError(errors[0].message), { lineNumber: line, column: column + 1 });
  }

  const locate = (node) => { node.loc = { start: position(node.start), end: position(node.end) }; };
  const visit = (node) => {
    locate(node);
    for (const key of visitorKeys[node.type] ?? []) {
      for (const child of [node[key]].flat()) if (child) visit(child);
    }
  };
  visit(program);
  program.comments = comments.map((c) => ({ ...c, range: [c.start, c.end] }));
  program.comments.forEach(locate);
  program.tokens = [];
  return { ast: program, visitorKeys };
}

export default { meta, parseForESLint };
