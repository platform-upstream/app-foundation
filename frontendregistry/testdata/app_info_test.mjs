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
