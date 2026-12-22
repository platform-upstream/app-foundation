// AppInfo (design module, DesignAppInfo.tsx) at the end of the More sheet:
// - the line "<App> 1.58.0 · Fundament v1.45.0" renders, a target high, text at least 14 px;
// - it keeps its height while /version is slow (skeleton), so nothing in the sheet moves;
// - a tap opens "Über diese App" with versions, commit link, session, push, facts and the device;
// - "Kopieren" puts the plain text on the clipboard;
// - a newer build on the server shows "Neue Version bereit" with "Neu laden";
// - the facts come from the signed-in route alone: not from /version, not when that route is
//   missing, refused or answers a page; asked for only when the sheet opens;
// - demo mode sends the app's header with both reads and shows the demo's facts, never the real ones;
// - "Cache leeren" asks first.
import { expect, test, type Page, type TestInfo } from '@playwright/test';

const once = (info: TestInfo) => ['iphone-402', 'desktop-chromium-1440'].includes(info.project.name);

async function openMore(page: Page, query = 'brand=paper&route=home&theme=light') {
  await page.goto(`./?${query}&sheet=more`);
  await page.waitForSelector('dialog.ds-sheet[open] .ds-tiles');
  // The sheet's entrance has ended (positions are read after it)
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
    .map((a) => a.finished.catch(() => undefined))));
}

test.describe('AppInfo', () => {
  test('the line renders at the end of the More sheet and opens the sheet', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    await openMore(page);
    const line = page.locator('dialog.ds-sheet[open] .ds-appinfo');
    await expect(line).toHaveText('Paper 1.58.0 · Fundament v1.45.0');
    const box = await line.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const extra = el.closest('.ds-sheet__extra')!;
      // The sheet's dialogs (closed) follow it in the DOM; nothing shown does
      const shown = [...extra.children].filter((c) => c.tagName !== 'DIALOG');
      return { h: r.height, font: parseFloat(getComputedStyle(el).fontSize), last: shown.at(-1) === el };
    });
    expect(box.h).toBeGreaterThanOrEqual(info.project.use.hasTouch ? 44 : 36);
    expect(box.font).toBeGreaterThanOrEqual(14);
    expect(box.last, 'the line is the last thing in the More sheet').toBe(true);

    await line.click();
    const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
    await expect(sheet.locator('h2').first()).toHaveText('Über diese App');
    const kv = (label: string) => sheet.locator('.ds-kv__row', { has: page.locator('.ds-kv__label', { hasText: new RegExp(`^${label}$`) }) }).locator('.ds-kv__value');
    await expect(kv('App')).toHaveText('1.58.0');
    await expect(kv('Fundament')).toHaveText('v1.45.0');
    await expect(kv('Go')).toHaveText('go1.27.4');
    await expect(kv('Commit').locator('a')).toHaveAttribute('href', 'https://github.com/acme/paper/commit/4f2c9e1b7d3a5c8e0f6b2a9d1c7e3f5a8b0d2c4e');
    await expect(kv('Commit')).toContainText('4f2c9e1');
    await expect(kv('Gebaut')).toHaveText(/^19\.12\.2026, \d\d:\d\d$/);
    await expect(kv('Live seit')).toHaveText(/^20\.12\.2026, \d\d:\d\d$/);
    await expect(kv('Plattform')).toHaveText('Acme');
    await expect(kv('Angemeldet als')).toHaveText('Sam Lee, sam@example.org');
    await expect(kv('Gültig bis')).toHaveText(/^\d\d\.\d\d\.\d{4}, \d\d:\d\d$/);
    await expect(kv('Mitteilungen')).toHaveText('An');
    await expect(kv('Schema')).toHaveText('42');
    await expect(kv('Datenbank')).toHaveText('48.2 MB');
    await expect(kv('Speicher belegt')).not.toHaveText('');
    await expect(sheet.getByRole('button', { name: 'Was ist neu' })).toBeVisible();
    await expect(sheet.locator('.ds-appinfo__badge[data-dot][data-tone="accent"]')).toHaveCount(1);
    // No update here: the lab's shell has not changed
    await expect(sheet.locator('.ds-banner')).toHaveCount(0);
  });

  test('"Kopieren" puts the plain text on the clipboard', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    await page.addInitScript(() => {
      const w = window as unknown as { copied: string[] };
      w.copied = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { w.copied.push(t); } } });
    });
    await openMore(page);
    await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
    const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
    await expect(sheet.locator('.ds-kv__value').first()).toHaveText('1.58.0');
    await sheet.getByRole('button', { name: 'Kopieren' }).click();
    await expect(page.locator('.ds-toast').filter({ hasText: 'Kopiert' })).toBeVisible();
    const text = await page.evaluate(() => (window as unknown as { copied: string[] }).copied.join('\n---\n'));
    expect(text).toContain('Über diese App: Paper');
    expect(text).toContain('App: 1.58.0');
    expect(text).toContain('Fundament: v1.45.0');
    expect(text).toContain('Commit: 4f2c9e1b7d3a5c8e0f6b2a9d1c7e3f5a8b0d2c4e');
    expect(text).toContain('Plattform: Acme');
    expect(text).toContain('Schema: 42');
    expect(text).toContain('Angemeldet als: Sam Lee, sam@example.org');
    expect(text).toMatch(/Browser: .+/);
  });

  test('a newer build on the server: "Neue Version bereit" with "Neu laden"', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    // The shell fetched by the check (not the page's own navigation) loads another entry module
    await page.route((url) => url.pathname === '/', async (route) => {
      if (route.request().resourceType() !== 'fetch') return route.continue();
      const res = await route.fetch();
      const html = (await res.text()).replace(/assets\/index-[\w-]+\.js/, 'assets/index-newer.js');
      return route.fulfill({ response: res, body: html });
    });
    await page.route('**/version.json', async (route) => {
      const res = await route.fetch();
      return route.fulfill({ response: res, json: { ...(await res.json()), version: '1.59.0' } });
    });
    await openMore(page);
    await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
    const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
    const banner = sheet.locator('.ds-banner');
    await expect(banner).toContainText('Neue Version bereit');
    await expect(banner).toContainText('1.59.0');
    const reload = banner.getByRole('button', { name: 'Neu laden' });
    await expect(reload).toBeVisible();
    await Promise.all([page.waitForEvent('load'), reload.click()]);
  });

  test('the line keeps its height while /version loads; nothing in the sheet moves', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    let release: () => void = () => {};
    const held = new Promise<void>((r) => { release = r; });
    await page.route('**/version.json', async (route) => { await held; await route.continue(); });
    await openMore(page);
    const line = page.locator('dialog.ds-sheet[open] .ds-appinfo');
    await expect(line).toHaveAttribute('data-loading', '');
    await expect(line.locator('.ds-skel')).toHaveCount(1);
    const before = await line.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const people = el.closest('.ds-sheet__extra')!.querySelector('.ds-group')!.getBoundingClientRect();
      return { top: r.top, h: r.height, people: people.top };
    });
    release();
    await expect(line).toHaveText('Paper 1.58.0 · Fundament v1.45.0');
    const after = await line.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const people = el.closest('.ds-sheet__extra')!.querySelector('.ds-group')!.getBoundingClientRect();
      return { top: r.top, h: r.height, people: people.top };
    });
    expect(after.h, 'the line keeps its height').toBeCloseTo(before.h, 0);
    expect(after.top, 'the line stays where it was').toBeCloseTo(before.top, 0);
    expect(after.people, 'the rows above stay').toBeCloseTo(before.people, 0);
  });

  test('the facts come from the signed-in route, asked for when the sheet opens', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    const asked: string[] = [];
    page.on('request', (r) => { if (r.url().endsWith('version.json')) asked.push(new URL(r.url()).pathname); });
    // Facts on the public answer (an older server) are not shown either
    await page.route((url) => url.pathname === '/version.json', async (route) => {
      const res = await route.fetch();
      return route.fulfill({ response: res, json: { ...(await res.json()), facts: [{ label: 'Öffentlich', value: 'nein' }] } });
    });
    await openMore(page);
    await expect(page.locator('dialog.ds-sheet[open] .ds-appinfo')).toHaveText('Paper 1.58.0 · Fundament v1.45.0');
    expect(asked).toEqual(['/version.json']);
    await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
    const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
    await expect(sheet.getByRole('region', { name: 'Daten' }).locator('.ds-kv__row')).toHaveCount(3);
    await expect(sheet).not.toContainText('Öffentlich');
    expect(asked).toEqual(['/version.json', '/api/version.json']);
  });

  for (const [name, answer] of Object.entries({
    refused: { status: 401, json: { error: 'Sign-in required.', facts: [{ label: 'Schema', value: '42' }] } },
    missing: { status: 404, json: { error: 'Not found.' } },
    'a page instead': { status: 200, contentType: 'text/html', body: '<!doctype html><title>Sign in</title>' },
  })) {
    test(`facts route ${name}: no section, the rest stands`, async ({ page }, info) => {
      test.skip(!once(info), 'one phone, one desktop');
      await page.route('**/api/version.json', (route) => route.fulfill(answer));
      await openMore(page);
      const answered = page.waitForResponse('**/api/version.json');
      await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
      await answered;
      const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
      await expect(sheet.locator('.ds-kv__value').first()).toHaveText('1.58.0');
      await expect(sheet.getByRole('region', { name: 'Dieses Gerät' })).toBeVisible();
      await expect(sheet.getByRole('region', { name: 'Daten' })).toHaveCount(0);
      await expect(sheet.locator('.ds-banner')).toHaveCount(0);
    });
  }

  test('demo mode: both reads carry the header, only the demo facts show', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    const seen: Record<string, string | undefined> = {};
    await page.route('**/version.json', async (route) => {
      const dataset = route.request().headers()['x-lab-dataset'];
      const path = new URL(route.request().url()).pathname;
      seen[path] = dataset;
      if (path !== '/api/version.json') return route.continue();
      return route.fulfill({ json: { version: '1.58.0', facts: [{ label: 'Schema', value: dataset === 'demo' ? '7' : '42', kind: 'number' }] } });
    });
    await openMore(page, 'brand=paper&route=home&theme=light&data=demo');
    await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
    const facts = page.locator('dialog.ds-appinfo-sheet[open]').getByRole('region', { name: 'Daten' });
    await expect(facts.locator('.ds-kv__value')).toHaveText(['7']);
    expect(seen).toEqual({ '/version.json': 'demo', '/api/version.json': 'demo' });
  });

  test('"Cache leeren" asks before it clears', async ({ page }, info) => {
    test.skip(!once(info), 'one phone, one desktop');
    await openMore(page);
    await page.locator('dialog.ds-sheet[open] .ds-appinfo').click();
    const sheet = page.locator('dialog.ds-appinfo-sheet[open]');
    await sheet.getByRole('button', { name: 'Cache leeren' }).click();
    const confirm = page.getByRole('dialog', { name: 'Cache leeren?' });
    await expect(confirm).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Leeren und neu laden' })).toBeVisible();
    await confirm.getByRole('button', { name: 'Schliessen' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(sheet).toBeVisible();
  });
});
