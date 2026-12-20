// Imports a dependency-free TypeScript module of the site (src/codeBreak.ts) from a Node script:
// natively where Node strips types (22.18+), else transpiled with the site's own TypeScript (the CI
// image's Debian Node 20 has no type stripping; gen.mjs runs there in `pnpm check`).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

/** The module at `url` (a file: URL of a .ts file without imports). */
export async function importTs(url) {
  if (process.features?.typescript) return import(url.href);
  const ts = createRequire(import.meta.url)('typescript');
  const source = readFileSync(fileURLToPath(url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }, fileName: fileURLToPath(url) });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}
