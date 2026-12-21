// Module `design`, AppInfo's logic (app-info.ts): parsing /version, the displayed versions and
// commit link, formats, whether this page's build is older, the plain text. Started by
// TestFrontendModuleLogic.
import assert from 'node:assert/strict';
import { load } from './ts.mjs';

const m = await load('design/app-info.ts');

// /version: the old four fields alone, the new ones, facts; anything else is not a version
{
  const old = m.parseVersion({ version: '1.58.0', commit: 'abc', foundation: 'v1.44.1', go: 'go1.27.4' });
  assert.deepEqual(old, { version: '1.58.0', commit: 'abc', foundation: 'v1.44.1', go: 'go1.27.4', built: '', started: '', platform: '', repo: '', whatsNew: '', facts: [] });
  const full = m.parseVersion({
    version: 'v2.0.0', commit: '0123456789abcdef', foundation: 'v1.45.0', go: 'go1.27.4', built: '2026-12-01T09:00:00Z',
    started: '2026-12-20T13:58:00Z', platform: 'Acme', repo: 'https://github.com/acme/app', whatsNew: '/whats-new.json',
    facts: [{ label: 'Schema', value: '12', kind: 'number' }, { label: '', value: 'x' }, null, { label: 'Notiz', value: 'frei' }],
  });
  assert.equal(full.whatsNew, '/whats-new.json');
  assert.deepEqual(full.facts, [{ label: 'Schema', value: '12', kind: 'number' }, { label: 'Notiz', value: 'frei', kind: undefined }]);
  assert.equal(m.parseVersion('<html>'), null);
  assert.equal(m.parseVersion({ go: 'go1' }), null);
  assert.equal(m.parseVersion([]), null);

  assert.equal(m.plainVersion('v1.58.0'), '1.58.0');
  assert.equal(m.plainVersion('1.58.0'), '1.58.0');
  assert.equal(m.taggedVersion('1.44.1'), 'v1.44.1');
  assert.equal(m.taggedVersion('v1.44.1'), 'v1.44.1');
  assert.equal(m.taggedVersion(''), '');
  assert.equal(m.shortCommit('0123456789abcdef'), '0123456');
  assert.equal(m.shortCommit('main'), 'main');
  assert.equal(m.commitUrl(full), 'https://github.com/acme/app/commit/0123456789abcdef');
  assert.equal(m.commitUrl({ repo: 'javascript:alert(1)', commit: 'abc' }), '');
  assert.equal(m.commitUrl({ repo: 'https://github.com/acme/app/', commit: '' }), '');
}

// Facts: only from a body that has them; the public /version has none
{
  assert.deepEqual(m.parseFacts({ version: '1.58.0' }), []);
  assert.deepEqual(m.parseFacts({ facts: 'x' }), []);
  assert.deepEqual(m.parseFacts(null), []);
  assert.deepEqual(m.parseFacts('<html>'), []);
  assert.deepEqual(m.parseFacts({ error: 'Sign-in required.' }), []);
  assert.deepEqual(m.parseFacts({ facts: [{ label: 'Schema', value: '12' }, { label: ' ' }, 3] }), [{ label: 'Schema', value: '12', kind: undefined }]);
}

// An answer is kept per route and headers: the demo's never stands in for the real one's
{
  assert.equal(m.versionKey('/api/version'), m.versionKey('/api/version', {}));
  assert.notEqual(m.versionKey('/api/version'), m.versionKey('/api/version', { 'X-App-Dataset': 'demo' }));
  assert.notEqual(m.versionKey('/api/version'), m.versionKey('/version'));
  assert.equal(m.versionKey('/v', { B: '1', A: '2' }), m.versionKey('/v', { a: '2', b: '1' }));
}

// The request: the app's headers go along; a refusal, a missing route and a page of HTML reject
{
  const calls = [];
  const answer = (status, body) => { globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(body, { status }); }; };
  answer(200, '{"version":"1.0.0","facts":[{"label":"Schema","value":"1"}]}');
  assert.equal(m.parseFacts(await m.fetchVersionBody('/api/version', { 'X-App-Dataset': 'demo' })).length, 1);
  assert.equal(calls[0].url, '/api/version');
  assert.deepEqual(calls[0].init.headers, { 'X-App-Dataset': 'demo', Accept: 'application/json' });
  assert.equal(calls[0].init.cache, 'no-store');
  for (const [status, body] of [[401, '{"facts":[]}'], [403, '{}'], [404, '{"error":"Not found."}'], [200, '<!doctype html>']]) {
    answer(status, body);
    await assert.rejects(m.fetchVersionBody('/api/version'), `${status}`);
  }
}

// Formats in de-CH
{
  assert.equal(m.formatDateTime('2026-12-20T13:58:00Z', 'de-CH').replace(/\s/g, ' '), new Intl.DateTimeFormat('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date('2026-12-20T13:58:00Z')).replace(/\s/g, ' '));
  assert.match(m.formatDateTime('2026-12-20T13:58:00Z'), /^20\.12\.2026/);
  assert.equal(m.formatDateTime('nonsense'), '');
  assert.equal(m.formatDateTime(''), '');
  assert.equal(m.formatBytes(840), '840 B');
  assert.equal(m.formatBytes(12_345_678), '12.3 MB');
  assert.equal(m.formatBytes(250_000_000_000), '250 GB');
  assert.equal(m.formatBytes(-1), '');
  assert.equal(m.formatFact({ label: 'DB', value: '1500000', kind: 'bytes' }), '1.5 MB');
  assert.equal(m.formatFact({ label: 'Zeilen', value: '81446', kind: 'number' }), new Intl.NumberFormat('de-CH').format(81446));
  assert.equal(m.formatFact({ label: 'Text', value: 'frei' }), 'frei');
  assert.equal(m.formatFact({ label: 'Zeit', value: 'gestern', kind: 'time' }), 'gestern');
}

// Is this page's build older than the server's?
{
  const server = { version: '1.59.0', commit: '0123456789abcdef' };
  assert.equal(m.buildDiffers(undefined, server), false);
  assert.equal(m.buildDiffers({}, server), false);
  assert.equal(m.buildDiffers({ commit: '0123456' }, server), false);
  assert.equal(m.buildDiffers({ commit: 'fedcba9' }, server), true);
  assert.equal(m.buildDiffers({ version: 'v1.59.0' }, server), false);
  assert.equal(m.buildDiffers({ version: '1.58.0' }, server), true);
  assert.equal(m.buildDiffers({ version: '1.58.0' }, { version: '', commit: '' }), false);

  const doc = (src) => ({ querySelector: () => (src == null ? null : { getAttribute: () => src }) });
  assert.equal(m.entryOf(doc('/assets/index-abc.js'), 'https://app.example.org/x/'), 'https://app.example.org/assets/index-abc.js');
  assert.equal(m.entryOf(doc('./assets/index-abc.js'), 'https://app.example.org/lab/'), 'https://app.example.org/lab/assets/index-abc.js');
  assert.equal(m.entryOf(doc(null), 'https://app.example.org/'), '');
}

// Plain text for a bug report
{
  assert.equal(m.plainText('Über diese App: Paper', [['App', '1.58.0'], ['Plattform', ''], ['Commit', 'abc']]), 'Über diese App: Paper\nApp: 1.58.0\nCommit: abc');
}

console.log('ok');
