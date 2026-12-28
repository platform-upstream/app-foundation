// Imports a dependency-free TypeScript module of the site (src/codeBreak.ts) from a Node script:
// natively where Node strips types (22.18+), else transpiled with the site's own TypeScript (the CI
// image's Debian Node 20 has no type stripping; gen.mjs runs there in `pnpm check`).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The module at `url` (a file: URL of a .ts file without imports). */
export async function importTs(url) {
  if (process.features?.typescript) return import(url.href);
  const { API, ModuleKind, ScriptTarget } = await import('typescript/sync');
  const source = readFileSync(fileURLToPath(url), 'utf8');
  const api = new API();
  let outputText;
  try {
    ({ outputText } = api.transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 }, fileName: fileURLToPath(url) }));
  } finally {
    api.close();
  }
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}
