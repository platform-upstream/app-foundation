// The lab's made-up courses: net worth over eight years and a current account over five, each one
// story in every period (the same day has the same value in 1 month, 1 year and 5 years).
import type { ChartPoint } from '../foundation/DesignChart.js';

/** The lab's today: its texts say "in 3 Tagen" for 9 December. */
const TODAY = [2026, 11, 6] as const;
export const daysAgo = (n: number) => new Date(TODAY[0], TODAY[1], TODAY[2] - n);

export type Period = '1m' | '1y' | '5y' | 'all';
export const PERIOD_WORDS: Record<Period, string> = { '1m': 'in 1 Monat', '1y': 'in 12 Monaten', '5y': 'in 5 Jahren', all: 'seit Beginn' };

/** The same "random" numbers on every load. */
function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** The last days of a daily course as points: daily up to a year, then every 7th or 14th day,
 *  counted back from today, so a day shown in two periods is the same point. */
function cut(daily: number[], period: Period): ChartPoint[] {
  const last = daily.length - 1;
  const days = Math.min(last, { '1m': 30, '1y': 365, '5y': 1826, all: Infinity }[period]);
  const every = period === 'all' ? 14 : period === '5y' ? 7 : 1;
  const out: ChartPoint[] = [];
  for (let ago = Math.floor(days / every) * every; ago >= 0; ago -= every) out.push({ date: daysAgo(ago), value: daily[last - ago]! });
  return out;
}

// Net worth: fixed marks [days ago, value], between them a walk that comes back to the next mark
const MARKS = [[2912, 38400], [1820, 71200], [1095, 96300], [730, 121900], [365, 146048], [240, 158300], [175, 151900], [30, 167900], [0, 170537]] as const;
const NET = (() => {
  const roll = dice(20261206), out: number[] = [];
  for (let m = 1; m < MARKS.length; m++) {
    const [d0, v0] = MARKS[m - 1]!, [d1, v1] = MARKS[m]!, n = d0 - d1;
    const walk = [0];
    for (let i = 1; i <= n; i++) walk.push(walk[i - 1]! + (roll() - 0.5) * v0 * 0.009);
    for (let i = 0; i < n; i++) out.push(Math.round(v0 + ((v1 - v0) * i) / n + walk[i]! - (walk[n]! * i) / n));
  }
  out.push(MARKS[MARKS.length - 1]![1]);
  return out;
})();

// A current account: salary and rent on the 28th, saving on the 1st, daily spending; ends on the
// detail's balance after its last three bookings (120.00, 26.80, 42.10)
const ACCOUNT = (() => {
  const roll = dice(4711), out: number[] = [];
  let balance = 6900;
  for (let ago = 1826; ago >= 0; ago--) {
    const day = daysAgo(ago).getDate();
    if (day === 28) balance += 6200 - 1850;
    if (day === 1) balance -= Math.max(0, balance - (7600 + roll() * 1500));
    if (ago > 2 && roll() > 0.35) balance -= 25 + roll() * 190;
    if (ago < 3) balance -= [42.1, 26.8, 120][ago]!;
    out.push(balance);
  }
  const shift = 8240.1 - out[out.length - 1]!;
  return out.map((v) => Math.round((v + shift) * 100) / 100);
})();

export const netWorth = (period: Period) => cut(NET, period);
export const account = (period: Period) => cut(ACCOUNT, period);
