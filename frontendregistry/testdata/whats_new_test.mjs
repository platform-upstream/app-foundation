// Module whats-new: the parser (lenient, newest first), the seen record (first visit, unseen,
// mark all), storage, the copy (same keys and placeholders in de and en), labels and dates.
// Started by TestWhatsNewLogic with the source path.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const m = await import(pathToFileURL(process.argv[2]).href);

const de = Object.keys(m.whatsNewLanguages.de).sort();
assert.deepEqual(Object.keys(m.whatsNewLanguages.en).sort(), de, 'de and en have the same keys');
for (const key of de) {
  const vars = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  assert.equal(vars(m.whatsNewLanguages.en[key]), vars(m.whatsNewLanguages.de[key]), `placeholders of ${key}`);
}

// Parser
assert.equal(m.parseWhatsNew(null), null);
assert.equal(m.parseWhatsNew('<html>'), null, 'the SPA shell is no file');
assert.equal(m.parseWhatsNew({ version: 2, entries: [] }), null, 'another version');
const doc = m.parseWhatsNew({
  version: 1, language: 'de', cursor: 'abc',
  entries: [
    { id: '2026-W50', date: '2026-12-11', title: 'Ältere Woche', features: [{ icon: 'zap', title: 'A', text: 'a', from: ['1'] }], fixes: ['Fix als Text'] },
    { id: '2026-W51', date: '2026-12-18', rev: 3, title: 'Neue Woche', features: [{ icon: 'house', title: 'B', text: 'b' }, { icon: '', title: 'kaputt', text: 'x' }], fixes: [{ text: 'Fix', from: ['2'] }, { nope: 1 }] },
    { id: 'kaputt', date: '18.12.2026', title: 'x', features: [{ icon: 'zap', title: 'A', text: 'a' }], fixes: [] },
    { id: 'leer', date: '2026-12-01', title: 'Nichts drin', features: [], fixes: [] },
    { id: '2026-W49', date: '2026-12-04', title: 'Nur Korrekturen', features: [], fixes: ['Eine'] },
  ],
});
assert.deepEqual(doc.entries.map((e) => e.id), ['2026-W51', '2026-W50', '2026-W49'], 'bad and empty entries dropped, newest first');
assert.equal(doc.entries[0].features.length, 1, 'a broken feature line is dropped');
assert.deepEqual(doc.entries[0].fixes, [{ text: 'Fix' }]);
assert.deepEqual(doc.entries[1].fixes, [{ text: 'Fix als Text' }], 'a fix may be a plain string');
assert.equal(doc.entries[1].rev, 1, 'rev defaults to 1');
assert.equal(doc.entries[0].features[0].from, undefined, 'sources are not kept for the page');

// Seen
const now = new Date('2026-12-20T10:00:00Z');
const first = m.firstVisit(doc, now);
assert.deepEqual(first.seen, { '2026-W49': 1 }, 'first visit: only entries older than 14 days count as seen');
assert.deepEqual(m.unseenOf(doc, first).map((e) => e.id), ['2026-W51', '2026-W50'], 'fix-only entries never count');
const all = m.markAllSeen(doc);
assert.deepEqual(m.unseenOf(doc, all), []);
assert.deepEqual(m.unseenOf(doc, { seen: { ...all.seen, '2026-W51': 2 } }).map((e) => e.id), ['2026-W51'], 'a grown week is new again');
assert.deepEqual(m.markAllSeen({ ...doc, entries: doc.entries.slice(0, 1) }).seen, { '2026-W51': 3 }, 'ids no longer in the file are dropped');

// Storage
const mem = new Map();
const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
assert.equal(m.loadSeen('touren', storage), null, 'first visit');
m.saveSeen('touren', all, storage);
assert.ok(mem.has('whats-new:touren'));
assert.deepEqual(m.loadSeen('touren', storage), all);
mem.set('whats-new:touren', '{kaputt');
assert.equal(m.loadSeen('touren', storage), null, 'an unreadable record is a first visit');
m.saveSeen('touren', all, { setItem: () => { throw new Error('quota'); } });
assert.equal(m.loadSeen('touren', undefined), null, 'no storage');

// Labels, dates, counts
const t = m.whatsNewText('de');
assert.equal(m.entryLabel({ id: '2026-W51', date: '2026-12-18' }, t), 'Woche 51');
assert.equal(m.entryLabel({ id: 'x', date: '2026-01-01' }, t), 'Woche 1', 'week from the date (1 January 2026 is in week 1)');
assert.equal(m.entryLabel({ id: 'x', date: '2027-01-01' }, t), 'Woche 53', '1 January 2027 is in week 53 of 2026');
assert.equal(m.entryLabel({ id: 'v1.4.0', version: '1.4.0', date: '2026-12-18' }, t), 'Version 1.4');
assert.equal(m.entryLabel({ id: 'v1.4.2', version: 'v1.4.2', date: '2026-12-18' }, m.whatsNewText('en')), 'Version 1.4.2');
assert.equal(m.entryDate('2026-12-18', 'de', now), '18. Dezember');
assert.equal(m.entryDate('2025-12-18', 'de', now), '18. Dezember 2025', 'with the year when it is not this year');
assert.equal(m.entryDate('2026-12-18', 'en', now), '18 December');
assert.equal(m.badgeLabel(1, t), '1 Update mit Neuerungen');
assert.equal(m.badgeLabel(2, t), '2 Updates mit Neuerungen');
assert.equal(m.fixesSummary(3, t), '3 kleine Korrekturen');
assert.equal(m.fill(t.newIn, { app: 'Touren' }), 'Neu in Touren');
assert.equal(m.whatsNewText('de', { title: 'Was ist neu' }).title, 'Was ist neu');
console.log('ok');
