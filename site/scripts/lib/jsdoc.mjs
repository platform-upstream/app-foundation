// The JSDoc of the module's components is their documentation: a component without one has no
// summary, and of two blocks above one declaration TypeScript keeps only the last (SplitView was
// described by its `panes` alone). Read from the text, without TypeScript, so the check runs anywhere.

const lineAt = (text, index) => text.slice(0, index).split('\n').length;

/** What is wrong with the JSDoc of a component file: one line per problem, `file:line: …`. */
export function jsdocProblems(source, file) {
  const problems = [];
  // Two blocks in a row, above a component or a prop: the first is lost
  for (const m of source.matchAll(/\*\/\s*\/\*\*(?=\s)/g)) {
    const end = source.indexOf('*/', m.index + m[0].length);
    const next = source.slice(end + 2).trimStart();
    // A run of three blocks is one problem, reported at the declaration's last pair
    if (/^\/\*\*\s/.test(next)) continue;
    problems.push(`${file}:${lineAt(source, m.index + m[0].length)}: two JSDoc blocks above \`${next.split('\n')[0].slice(0, 60)}\`: only the last one counts; join them into one`);
  }
  for (const m of source.matchAll(/^export (?:async )?(?:function|const) ([A-Z]\w*)/gm)) {
    if (!/[a-z]/.test(m[1])) continue; // a constant (FORM_TEXT_DE)
    if (!/\*\/\s*$/.test(source.slice(0, m.index)) || !/\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*$/.test(source.slice(0, m.index))) {
      problems.push(`${file}:${lineAt(source, m.index)}: ${m[1]} has no JSDoc: a /** comment */ directly above the export says what it is and when to use it`);
    }
  }
  return problems;
}
