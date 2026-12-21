// Module `design`: the arithmetic of the charts (chart-core.ts): scales, dates, gaps, zoom, shares.
// Started by TestFrontendModuleLogic.
import assert from 'node:assert/strict';
import { load } from './ts.mjs';

const { chartTime, chartSeries, valueScale, timeTicks, chartRuns, thinRuns, chartPaths, nearestIndex, chartKey, sameStory, joinSeries, sharePercents, viewX, viewY } = await load('design/chart-core.ts');

// Dates: a plain day is local midnight; unsorted points sort, unreadable ones go, NaN is a gap
assert.equal(chartTime('2026-03-12'), new Date(2026, 2, 12).getTime());
assert.equal(chartTime('2026-03'), new Date(2026, 2, 1).getTime());
assert.deepEqual(chartSeries([{ date: '2026-02-01', value: 2 }, { date: '2026-01-01', value: NaN }, { date: 'x', value: 1 }]).map((p) => p.v), [null, 2]);

// The value scale: round, 3 to 5 lines, holds both ends
for (const [lo, hi] of [[146048, 170537], [0, 9], [-460, 620], [-14800, -12400], [0.02, 0.031], [999, 1001], [1, 1e7], [8240.1, 8240.4]]) {
  const s = valueScale(lo, hi);
  assert.ok(s.ticks.length >= 3 && s.ticks.length <= 5, `${lo}..${hi}: ${s.ticks}`);
  assert.ok(s.y0 <= lo && s.y1 >= hi, `${lo}..${hi} inside ${s.y0}..${s.y1}`);
  assert.ok((hi - lo) / (s.y1 - s.y0) > 0.45, `${lo}..${hi} fills the plot: ${s.ticks}`);
  if (lo < 0 && hi > 0) assert.ok(s.ticks.includes(0), 'a course through zero has its zero line');
}
assert.ok(valueScale(5, 9, true).ticks.includes(0));
{ const s = valueScale(5000, 5000); assert.ok(s.y0 < 5000 && s.y1 > 5000 && s.y0 > 0 && s.ticks.includes(5000), `equal values: ${s.ticks}`); }
assert.deepEqual(valueScale(0, 0).ticks, [0]);
assert.deepEqual(valueScale(Infinity, -Infinity).ticks, []);

// The dates: calendar moments, 2 to 5, room for every label, January carries the year
{
  const end = new Date(2026, 11, 6).getTime(), back = (d) => new Date(2026, 11, 6 - d).getTime();
  const year = timeTicks(back(365), end, 288);
  assert.equal(year[0].text, '2026');
  assert.deepEqual(year.map((k) => new Date(k.t).getMonth()), [0, 3, 6, 9]);
  for (const k of year) assert.equal(new Date(k.t).getDate(), 1);
  for (const k of timeTicks(back(30), end, 288)) assert.equal(new Date(k.t).getDay(), 1, 'weeks stand on Mondays');
  for (const days of [1, 2, 3, 6, 10, 30, 45, 90, 180, 365, 800, 1826, 2912, 20000]) for (const width of [200, 288, 700]) {
    const ticks = timeTicks(back(days), end, width);
    assert.ok(ticks.length >= 2 && ticks.length <= 5, `${days} days in ${width}: ${ticks.map((k) => k.text)}`);
    assert.equal(new Set(ticks.map((k) => k.t)).size, ticks.length);
    for (let i = 1; i < ticks.length; i++) if (ticks.length > 2) assert.ok(((ticks[i].t - ticks[i - 1].t) / (end - back(days))) * width >= ticks[i].text.length * 8, `${days} days in ${width}: labels touch`);
  }
  assert.equal(timeTicks(end, end, 288).length, 1, 'one day, one label');
}

// Gaps split the line, a value alone draws no line, the area ends on zero or the plot's edge
{
  const runs = chartRuns([{ t: 0, v: 1 }, { t: 1, v: 2 }, { t: 2, v: null }, { t: 3, v: 3 }, { t: 4, v: null }, { t: 5, v: 1 }, { t: 6, v: 0 }]);
  assert.deepEqual(runs.map((r) => r.length), [2, 1, 2]);
  const p = chartPaths(runs, { x0: 0, x1: 6, y0: 0, y1: 4 }, { area: true });
  assert.equal(p.line.match(/M/g).length, 2);
  assert.match(p.area, /V100\.00H0\.00Z/);
  assert.match(chartPaths([[{ t: 0, v: -1 }, { t: 1, v: 1 }]], { x0: 0, x1: 1, y0: -1, y1: 1 }, { area: true }).area, /V50\.00H/);
  assert.match(chartPaths(runs, { x0: 0, x1: 6, y0: 0, y1: 4 }, { step: true }).line, /^M0\.00,75\.00H16\.67V50\.00/);
}
// Thinning keeps ends and extremes
{
  const run = Array.from({ length: 5000 }, (_, t) => ({ t, v: t === 3333 ? 99 : t === 1234 ? -99 : Math.sin(t) }));
  const [thin] = thinRuns([run]);
  assert.ok(thin.length <= 620 && thin[0].t === 0 && thin.at(-1).t === 4999);
  assert.ok(thin.some((p) => p.v === 99) && thin.some((p) => p.v === -99));
  for (let i = 1; i < thin.length; i++) assert.ok(thin[i].t > thin[i - 1].t);
}

// Reading: the nearest point, keys
assert.equal(nearestIndex([], 5), -1);
assert.equal(nearestIndex([{ t: 0 }], 5), 0);
assert.equal(nearestIndex([{ t: 0 }, { t: 10 }, { t: 20 }], 14), 1);
assert.equal(nearestIndex([{ t: 0 }, { t: 10 }, { t: 20 }], 99), 2);
assert.equal(chartKey('ArrowLeft', 5, 50), 4);
assert.equal(chartKey('ArrowLeft', 5, 50, true), 0);
assert.equal(chartKey('ArrowRight', 0, 500, true), 10);
assert.equal(chartKey('End', 0, 50), 49);
assert.equal(chartKey('Tab', 0, 50), undefined);

// Zoom: another span of the same course, not another course
{
  const a = [{ t: 1, v: 1 }, { t: 2, v: 2 }, { t: 3, v: 3 }], b = [{ t: 2, v: 2 }, { t: 3, v: 3 }];
  assert.ok(sameStory(a, b));
  assert.ok(!sameStory(a, [{ t: 2, v: 9 }, { t: 3, v: 3 }]));
  assert.ok(!sameStory(a, [{ t: 8, v: 1 }]));
  assert.deepEqual(joinSeries(a, b).map((p) => p.t), [1, 2, 3]);
  assert.equal(viewX(5, { x0: 5, x1: 5, y0: 0, y1: 1 }), 0.5);
  assert.equal(viewY(1, { x0: 0, x1: 1, y0: 0, y1: 4 }), 0.75);
}

// Shares add up to 100
assert.deepEqual(sharePercents([1, 1, 1]), [34, 33, 33]);
assert.deepEqual(sharePercents([0, -5]), [0, 0]);
assert.equal(sharePercents([1850, 912, 588, 356, 410]).reduce((a, b) => a + b), 100);
console.log('chart: ok');
