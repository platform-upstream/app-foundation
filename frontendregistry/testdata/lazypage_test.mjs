// Loads pwa-shell's lazyPage (argv[2], TypeScript through Node's type stripping) with React
// stubbed and checks preload: one shared request, a promise that resolves once the chunk is here,
// never rejects, and tries a failed load again. Started by TestLazyPage.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'react') return { url: 'stub:react', shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === 'stub:react') return { format: 'module', source: 'export const createElement = () => null; export const lazy = (f) => f; export const useState = (v) => [typeof v === "function" ? v() : v, () => {}];', shortCircuit: true };
    return next(url, context);
  },
});

const { lazyPage } = await import(pathToFileURL(process.argv[2]).href);

let calls = 0;
let fail = true;
const load = () => { calls++; return fail ? Promise.reject(new Error('offline')) : Promise.resolve({ Month: () => null }); };
const Page = lazyPage(load, 'Month');

// A failed load: preload resolves (no unhandled rejection) and the next call loads again
assert.equal(await Page.preload(), undefined);
assert.equal(calls, 1);
fail = false;
const first = Page.preload();
const second = Page.preload();
assert.ok(first instanceof Promise);
await Promise.all([first, second]);
assert.equal(calls, 2, 'two preloads while one is pending share the request');
await Page.preload();
assert.equal(calls, 2, 'a loaded chunk is not fetched again');
console.log('lazyPage ok');
