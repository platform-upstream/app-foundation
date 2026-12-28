// WorkPlan, ApprovalCard and ChangeList (DesignAi.tsx) in every state: nothing jumps, nothing leaves
// its box, and a screen reader hears what changes.
import { expect, test, type Page } from '@playwright/test';
import { auditPage, settle } from './foundation/phone-audit.ts';
import { designAudit } from './foundation/design-audit.ts';

const PLAN = ['proposed', 'running', 'stopping', 'stopped', 'failed', 'done'];
const ASK = ['waiting', 'checking', 'running', 'failed', 'expired', 'declined', 'done'];
const LONG = /Rechtsschutz|Lebensmittelgross/;

async function open(page: Page, query = 'brand=omni') {
  await page.goto(`./?${query}&probe=ai`);
  await page.waitForSelector('.ds-plan');
}
const chip = (page: Page, name: string) => page.locator('.ds-chip', { hasText: new RegExp(`^${name}$`) }).click();

for (const [brand, theme] of [['omni', 'light'], ['finance', 'dark']] as const) {
  test(`every state passes the audits (${brand}, ${theme})`, async ({ page }, info) => {
    test.skip(!['iphone-402', 'iphone-320', 'ipad-820-portrait', 'desktop-chromium-1440'].includes(info.project.name), 'four widths tell');
    test.setTimeout(180_000); // a full audit per state: close to a minute on a free machine
    await open(page, `brand=${brand}&theme=${theme}`);
    const found: string[] = [];
    for (let i = 0; i < ASK.length; i++) {
      await chip(page, `plan ${PLAN[i % PLAN.length]}`);
      await chip(page, `ask ${ASK[i]}`);
      await page.evaluate(() => document.querySelector('.app-shell-main')!.scrollTo(0, 0));
      await settle(page);
      const skip = ['layout-shift', ...(info.project.use.hasTouch ? [] : ['tap-target'])];
      for (const f of await auditPage(page, designAudit({ skip }))) if (!(f.check === 'ds-label-break' && LONG.test(f.detail))) found.push(`${PLAN[i % PLAN.length]}/${ASK[i]} ${f.check}: ${f.selector ?? ''} ${f.detail}`);
      const wide = await page.evaluate(() => { const m = document.querySelector('.app-shell-main')!; return m.scrollWidth - m.clientWidth; });
      if (wide > 1) found.push(`${ASK[i]}: ${wide}px too wide`);
    }
    expect([...new Set(found)]).toEqual([]);
  });
}

test('steps keep their height and place while the plan runs', async ({ page }) => {
  await open(page);
  const tops = () => page.locator('.ds-plan').first().locator('li').evaluateAll((all) => all.map((li) => { const b = li.getBoundingClientRect(); const c = li.closest('.ds-plan')!.getBoundingClientRect(); return [Math.round(b.top - c.top), Math.round(b.height)]; }));
  const before = await tops();
  for (const state of ['running', 'stopping', 'stopped']) {
    await chip(page, `plan ${state}`);
    expect(await tops(), state).toEqual(before);
  }
});

test('a finished plan folds away and opens again; the next run shows its steps', async ({ page }) => {
  await open(page);
  const plan = page.locator('.ds-plan').first();
  await chip(page, 'plan done');
  const fold = plan.getByRole('button', { name: '5 Schritte ansehen' });
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(plan.locator('ol')).toBeHidden();
  await fold.click();
  await expect(fold).toHaveAttribute('aria-expanded', 'true');
  await expect(plan.getByText('24 Dinge')).toBeVisible();
  await chip(page, 'plan running');
  await expect(plan.locator('li[aria-current="step"]')).toContainText('Packliste anpassen, läuft');
  await chip(page, 'plan done');
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
});

test('an approval says its state; a decided one keeps no promise', async ({ page }) => {
  await open(page);
  const card = page.locator('.ds-approval');
  await expect(card.getByText('Das lässt sich nicht zurückholen.')).toBeVisible();
  await chip(page, 'ask running');
  await expect(card).toHaveAttribute('aria-busy', 'true');
  await chip(page, 'ask done');
  await expect(card.locator('[aria-live]')).toHaveText('Gesendet um 14:32.');
  await expect(card.getByText('Das lässt sich nicht zurückholen.')).toHaveCount(0);
  await expect(card.getByRole('button')).toHaveCount(0);
});

test('changes stand by their new value, unsure ones apart and not chosen', async ({ page }) => {
  await open(page, 'brand=finance');
  const list = page.locator('.ds-changes');
  await expect(list.locator('h2')).toHaveText(['Lebensmittel2', 'Mobilität1', 'Bitte prüfen1']);
  const picked = page.getByTestId('picked');
  await expect(picked).toHaveText('a b c');
  await list.getByRole('button', { name: 'Keine, Lebensmittel' }).click();
  await expect(picked).toHaveText('b');
  await list.getByRole('button', { name: 'Alle, Lebensmittel' }).click();
  await list.getByRole('checkbox', { name: /Rechtsschutz/ }).click();
  await expect(picked).toHaveText('a b c d');
  await list.getByRole('checkbox', { name: /Acme Bahn/ }).focus();
  await page.keyboard.press('Space');
  await expect(picked).toHaveText('a c d');
});
