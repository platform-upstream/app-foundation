/**
 * Performance audit as Playwright tests (app-foundation registry module `phone-audit`).
 * Registry-owned: do not edit in an application. The application describes its ways through the
 * app (a tab, a segment, an entry and back) and keeps a budget; each way runs `runs` times at 4x
 * CPU in Chromium and the median is held against the budget:
 *
 *   import { perfAudit } from './foundation/perf-audit.ts';
 *   perfAudit({
 *     setup: mockApi,
 *     steps: [
 *       { name: 'tab Ablage', path: '/', act: (page) => page.getByRole('link', { name: 'Ablage' }).click(),
 *         ready: () => !!document.querySelector('[data-page="ablage"] .ds-row') },
 *     ],
 *   });
 *
 * Measured from the input (pointerdown) or the start of `act`:
 *   firstPaint   ms until the first frame in which `ready` holds (budget 100, +30 % tolerance)
 *   longTasks    long tasks (> 50 ms) until the page is quiet (budget 0)
 *   fullRecalcs  style recalculations that touch more than half the DOM (trace, budget 1)
 *   nodes        DOM elements once quiet (budget 3000)
 *   cls          summed layout shifts until the page is quiet, without those right after the input
 *                (Layout Instability API: the new content pushing what was painted; budget 0.05)
 * Counts are exact; times get the tolerance, CI runners vary. WebKit has no long-task observer and
 * no CPU throttling: the audit runs in Chromium only and skips elsewhere.
 */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { phoneContextOptions, PHONE_VIEWPORTS, type PhoneViewport } from './phone-audit.ts';

export interface PerfStep {
  /** Test title. */
  name: string;
  /** Start address; the page is opened there before every run. */
  path: string;
  /** Waits until the start page is ready (default: network idle). */
  start?: (page: Page) => Promise<void>;
  /** The interaction to measure (a click, a key, a history.back()). */
  act: (page: Page) => Promise<void>;
  /** Runs in the page each frame; true once the new content is painted. */
  ready: () => boolean;
  /** This way's own budget, over the config's. */
  budget?: PerfBudget;
}

export interface PerfBudget {
  /** ms to the first frame with the new content at 4x CPU (default 100). */
  firstPaint?: number;
  /** Long tasks (> 50 ms) per way (default 0). */
  longTasks?: number;
  /** Style recalculations over more than half the DOM per way (default 1). */
  fullRecalcs?: number;
  /** DOM elements on the page once quiet (default 3000). */
  nodes?: number;
  /** Summed layout-shift score of the way (default 0.05). */
  cls?: number;
  /** Tolerance on times, 0.3 = 30 % (default 0.3). */
  tolerance?: number;
}

export interface PerfResult {
  firstPaint: number;
  settle: number;
  longTasks: number;
  longTaskMax: number;
  fullRecalcs: number;
  nodes: number;
  cls: number;
}

export interface PerfAuditConfig {
  steps: PerfStep[];
  /** Fixtures for every way (page.route mocks), before the page opens. */
  setup?: (page: Page) => Promise<void>;
  budget?: PerfBudget;
  /** Runs per way; the median counts (default 5). */
  runs?: number;
  /** CPU slowdown (default 4). */
  cpu?: number;
  /** Default: 390x844. */
  viewport?: PhoneViewport;
  locale?: string;
}

const DEFAULT_BUDGET: Required<PerfBudget> = { firstPaint: 100, longTasks: 0, fullRecalcs: 1, nodes: 3000, cls: 0.05, tolerance: 0.3 };

/** In-page instruments: long tasks, layout shifts, a frame clock, the input time. */
const INSTRUMENT = `(() => {
  const P = window.__dsPerf = { longtasks: [], shifts: [], t0: 0, armed: false };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.longtasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) P.shifts.push([e.startTime, e.value]); }).observe({ type: 'layout-shift', buffered: true }); } catch {}
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (P.armed) { P.t0 = performance.now(); P.armed = false; } }, { capture: true });
})();`;

/** Waits in the page for `ready`, then until nothing animates and no long task ran for 300 ms. */
async function watch(page: Page, ready: string, maxMs: number): Promise<{ firstPaint: number; settle: number; longTasks: number; longTaskMax: number; nodes: number; cls: number }> {
  return page.evaluate(({ ready, maxMs }) => new Promise((resolve) => {
    const P = (window as unknown as { __dsPerf: { longtasks: [number, number][]; shifts: [number, number][]; t0: number } }).__dsPerf;
    // The start is read again each frame: the input (pointerdown, keydown) moves it to the moment
    // of the touch, after Playwright's own waiting for the element to be still
    let t0 = P.t0;
    const isReady = new Function(`return (${ready})()`) as () => boolean;
    const busy = () => document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity && (!a.timeline || a.timeline instanceof DocumentTimeline));
    let first: number | null = null;
    let lastBusy = t0;
    const tick = () => {
      const now = performance.now();
      if (P.t0 !== t0) { t0 = P.t0; if (lastBusy < t0) lastBusy = t0; }
      if (first == null) { try { if (isReady()) first = now; } catch { /* not there yet */ } }
      if (first == null || busy()) lastBusy = now;
      for (const [s, d] of P.longtasks) if (s >= t0 - 5 && s + d > lastBusy) lastBusy = s + d;
      if ((first != null && now - lastBusy > 300) || now - t0 > maxMs) {
        const tasks = P.longtasks.filter(([s]) => s >= t0 - 5 && s <= lastBusy + 5);
        resolve({
          firstPaint: first == null ? Infinity : first - t0,
          settle: Math.max(lastBusy, first ?? lastBusy) - t0,
          longTasks: tasks.length,
          longTaskMax: Math.max(0, ...tasks.map((t) => t[1])),
          nodes: document.getElementsByTagName('*').length,
          cls: P.shifts.filter(([s]) => s >= t0 - 5).reduce((sum, [, v]) => sum + v, 0),
        });
      } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { ready, maxMs });
}

interface TraceEvent { name: string; ph: string; args?: { elementCount?: number; data?: { elementCount?: number } } }

/** Style recalculations in the trace that touched more than half of `nodes` elements. */
function fullRecalcs(trace: { toString(encoding: 'utf8'): string }, nodes: number): number {
  const parsed = JSON.parse(trace.toString('utf8')) as { traceEvents?: TraceEvent[] } | TraceEvent[];
  const events = Array.isArray(parsed) ? parsed : parsed.traceEvents ?? [];
  let count = 0;
  for (const event of events) {
    if (event.name !== 'UpdateLayoutTree' && event.name !== 'RecalculateStyles') continue;
    const elements = event.args?.elementCount ?? event.args?.data?.elementCount;
    if (typeof elements === 'number' && elements > nodes / 2) count++;
  }
  return count;
}

/** Opens the way's start, throttles the CPU, runs `act` under a trace and measures it once. */
export async function measureStep(browser: Browser, page: Page, step: PerfStep, cpu = 4): Promise<PerfResult> {
  await page.goto(step.path);
  if (step.start) await step.start(page);
  else await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
  await page.evaluate(() => {
    const P = (window as unknown as { __dsPerf: { t0: number; armed: boolean } }).__dsPerf;
    P.t0 = performance.now();
    P.armed = true;
  });
  const watching = watch(page, step.ready.toString(), 8000);
  await step.act(page);
  const result = await watching;
  const trace = await browser.stopTracing();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.detach();
  return { ...result, fullRecalcs: fullRecalcs(trace, result.nodes) };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] ?? 0 : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/** The medians of several runs. */
export function medianResult(runs: PerfResult[]): PerfResult {
  const pick = (key: keyof PerfResult) => median(runs.map((r) => r[key]));
  return { firstPaint: pick('firstPaint'), settle: pick('settle'), longTasks: pick('longTasks'), longTaskMax: pick('longTaskMax'), fullRecalcs: pick('fullRecalcs'), nodes: pick('nodes'), cls: pick('cls') };
}

/** What breaks the budget, as readable lines (empty: within budget). */
export function overBudget(result: PerfResult, budget: PerfBudget = {}): string[] {
  const b = { ...DEFAULT_BUDGET, ...budget };
  const out: string[] = [];
  const limit = b.firstPaint * (1 + b.tolerance);
  if (result.firstPaint > limit) out.push(`first paint ${Math.round(result.firstPaint)} ms over ${b.firstPaint} ms (+${Math.round(b.tolerance * 100)} %)`);
  if (result.longTasks > b.longTasks) out.push(`${result.longTasks} long tasks (largest ${Math.round(result.longTaskMax)} ms), budget ${b.longTasks}`);
  if (result.fullRecalcs > b.fullRecalcs) out.push(`${result.fullRecalcs} full style recalculations, budget ${b.fullRecalcs}`);
  if (result.nodes > b.nodes) out.push(`${result.nodes} DOM elements, budget ${b.nodes}`);
  if (result.cls > b.cls) out.push(`layout shifted by ${result.cls.toFixed(3)}, budget ${b.cls}`);
  return out;
}

/** Registers one test per way. Call once at the top level of a spec. */
export function perfAudit(config: PerfAuditConfig): void {
  const viewport = config.viewport ?? PHONE_VIEWPORTS[1] ?? PHONE_VIEWPORTS[0];
  if (!viewport) return;
  test.describe(`perf ${viewport.name}`, () => {
    test.use(phoneContextOptions(viewport, config.locale ? { locale: config.locale } : {}));
    for (const step of config.steps) {
      test(step.name, async ({ browser, browserName, context }) => {
        test.skip(browserName !== 'chromium', 'long tasks, CPU throttling and traces exist in Chromium only');
        test.setTimeout(120_000);
        const runs: PerfResult[] = [];
        for (let i = 0; i < (config.runs ?? 5); i++) {
          const page = await context.newPage();
          await page.addInitScript(INSTRUMENT);
          await config.setup?.(page);
          runs.push(await measureStep(browser, page, step, config.cpu ?? 4));
          await page.close();
        }
        const result = medianResult(runs);
        await test.info().attach('perf-audit.json', { body: JSON.stringify({ median: result, runs }, null, 2), contentType: 'application/json' });
        const over = overBudget(result, { ...config.budget, ...step.budget });
        expect(over, over.join('\n')).toEqual([]);
      });
    }
  });
}
