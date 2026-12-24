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
assert.deepEqual(doc.entries[1].features[0].from, ['1'], 'the commits tell a card shown from a new one');
assert.equal(doc.entries[0].features[0].scene, undefined, 'no picture, no card');

// Seen
const now = new Date('2026-12-20T10:00:00Z');
const first = m.firstVisit(doc, now);
assert.deepEqual(first.seen, { '2026-W49': 1 }, 'first visit: only entries older than 14 days count as seen');
assert.deepEqual(m.unseenOf(doc, first).map((e) => e.id), ['2026-W51', '2026-W50'], 'fix-only entries never count');
const all = m.markAllSeen(doc);
assert.deepEqual(m.unseenOf(doc, all), []);
assert.deepEqual(m.unseenOf(doc, { seen: { ...all.seen, '2026-W51': 2 } }).map((e) => e.id), ['2026-W51'], 'a grown week is new again');
assert.deepEqual(m.markAllSeen({ ...doc, entries: doc.entries.slice(1) }, all).seen, all.seen, 'a window with an older file forgets nothing');
assert.equal(m.markAllSeen(doc, { seen: { '2026-W51': 9 } }).seen['2026-W51'], 9, 'the higher rev stays');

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
// Cards: only features with a picture, never twice, once a day, at most five
const cardDoc = (entries) => m.parseWhatsNew({ version: 1, language: 'de', entries });
const feature = (title, from, scene) => ({ icon: 'zap', title, text: 'x', from, ...(scene ? { scene, labels: ['Eins', 2, 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'] } : {}) });
const monday = cardDoc([{ id: '2026-W51', date: '2026-12-14', title: 'T', features: [feature('A', ['aaa'], 'steps'), feature('Klein', ['bbb'])], fixes: [] }]);
assert.deepEqual(monday.entries[0].features[0].labels, ['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf'], 'at most five words, only words');
const none = { seen: {} };
const at = (d) => new Date(2026, 11, d, 9);
let due = m.dueCards(monday, none, { keys: [] }, at(14));
assert.deepEqual(due.map((c) => c.feature.title), ['A'], 'a small thing gets no card');
let shown = m.markShown(m.cardsOf(monday.entries), { keys: [] }, m.localDay(at(14)));
assert.deepEqual(shown, { keys: ['aaa'], day: '2026-12-14' });
const wednesday = cardDoc([{ id: '2026-W51', date: '2026-12-16', rev: 2, title: 'T', features: [feature('A, neu benannt', ['aaa'], 'steps'), feature('C', ['ccc'], 'chat')], fixes: [] }]);
assert.deepEqual(m.dueCards(wednesday, none, shown, at(14)), [], 'nothing a second time on the same day');
assert.deepEqual(m.dueCards(wednesday, none, shown, at(16)).map((c) => c.feature.title), ['C'], 'a week written again shows only what is new');
assert.deepEqual(m.dueCards(wednesday, m.markAllSeen(wednesday), m.markShown(m.cardsOf(wednesday.entries), { keys: [] }), at(16)), [], 'read in the history: no cards');
assert.deepEqual(m.dueCards(wednesday, m.markAllSeen(wednesday), { keys: [] }, new Date(2027, 2, 1, 9)).map((c) => c.feature.title), ['A, neu benannt', 'C'], 'the first time: the newest cards whatever their age');
const point = (n) => ({ icon: 'zap', lead: `P${n}`, text: 'dazu' });
const bullets = (points, scene = 'list') => cardDoc([{ id: 'v3', date: '2026-12-16', title: 'T', features: [{ ...feature('P', ['p'], scene), points }], fixes: [] }]).entries[0].features[0].points;
assert.deepEqual(bullets([point(1), { icon: 'zap', lead: 'x' }, point(2), point(3), point(4), point(5)]).map((p) => p.lead), ['P1', 'P2', 'P3', 'P4'], 'at most four bullets, only complete ones');
assert.equal(bullets([point(1)]), undefined, 'one bullet is none: the sentence stands');
assert.equal(bullets([point(1), point(2)], ''), undefined, 'bullets belong to a card');
const many = cardDoc([{ id: 'v2', date: '2026-12-16', title: 'T', features: ['a', 'b', 'c', 'd'].map((k) => feature(k, [k], 'list')), fixes: [] }, { id: 'v1', date: '2026-12-15', title: 'T', features: ['e', 'f'].map((k) => feature(k, [], 'list')), fixes: [] }]);
assert.deepEqual(m.dueCards(many, none, { keys: [] }, at(16)).map((c) => c.feature.title), ['a', 'b', 'c', 'd', 'e'], 'newest first, at most five');
assert.deepEqual(m.markShown(m.cardsOf(many.entries), shown).day, '2026-12-14', 'reading the history keeps the day');
assert.ok(m.markShown(m.cardsOf(many.entries), shown).keys.includes('v1/f'), 'a line without commits is known by entry and title');
assert.ok(m.markShown(m.cardsOf(many.entries), shown).keys.includes('aaa'), 'what was shown before stays shown');
assert.deepEqual(m.loadShown('touren', storage), { keys: [] });
assert.equal(m.saveShown('touren', shown, storage), true);
assert.deepEqual(m.loadShown('touren', storage), shown);
assert.equal(m.saveShown('touren', shown, { setItem: () => { throw new Error('quota'); } }), false, 'not stored: nothing may open by itself');
assert.equal(m.saveShown('touren', shown, undefined), false);
// The steps beside a picture: its own, else the points, else the sentence
const walk = (more) => cardDoc([{ id: 'v4', date: '2026-12-16', title: 'T', features: [{ ...feature('S', ['s'], 'list'), ...more }], fixes: [] }]).entries[0].features[0];
assert.deepEqual(m.stepsOf(walk({ steps: ['Eins', 2, 'Zwei', 'Drei', 'Vier'], points: [point(1), point(2)] })), ['Eins', 'Zwei', 'Drei'], 'three steps at most');
assert.deepEqual(m.stepsOf(walk({ steps: ['Allein'], points: [point(1), point(2), point(3), point(4)] })), ['P1 dazu', 'P2 dazu', 'P3 dazu'], 'one step is none: the points');
assert.deepEqual(m.stepsOf(walk({})), ['x'], 'the sentence');
assert.equal(walk({ short: 'Depot' }).short, 'Depot');
assert.equal(m.countLabel(3, t), 'Drei Dinge sind neu');
assert.equal(m.countLabel(9, t), '9 Dinge sind neu');
assert.equal(m.countLabel(1, m.whatsNewText('en')), 'One thing is new');
// The overview's own sentence stands only for the cards it was written for
const said = m.parseWhatsNew({ version: 1, language: 'de', intro: { text: 'Beides neu.', cards: ['a', 'b'] }, entries: [{ id: 'v5', date: '2026-12-16', title: 'T', features: ['a', 'b', 'c'].map((k) => feature(k, [k], 'list')), fixes: [] }] });
const three = m.cardsOf(said.entries);
assert.equal(m.introFor(three.slice(0, 2), said.intro), 'Beides neu.');
assert.equal(m.introFor(three, said.intro), undefined);
assert.equal(m.introFor(three.slice(1), said.intro), undefined);
assert.equal(many.intro, undefined);
assert.equal(m.cardsKey('touren'), 'whats-new-steps:touren', 'a key of its own: who saw the plain cards sees the walk-through once');
console.log('ok');
