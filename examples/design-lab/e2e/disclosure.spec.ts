// Disclosure (design module): opens and closes in place with aria-expanded, nothing outside it
// moves sideways or above it, the chevron turns, the head's hover surface is concentric with the
// box (6 inside, radius minus 6), a closed box alone takes the hover as a whole. Audit
// ds-hover-radius.
import { expect, test, type TestInfo } from '@playwright/test';
import { designAudit } from './foundation/design-audit.ts';
import { auditPage } from './foundation/phone-audit.ts';

const mouse = (info: TestInfo) => !info.project.use.hasTouch;

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?brand=finance&route=kit&theme=light');
  await page.locator('.ds-disclosure').first().scrollIntoViewIfNeeded();
});

test('opens and closes: aria-expanded, the panel shows, the chevron turns; what lies above stays put', async ({ page }) => {
  const head = page.getByRole('button', { name: /Grundlagen und Grenzen/ });
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  const panel = page.locator(`#${await head.getAttribute('aria-controls')}`);
  await expect(panel).toBeHidden();
  const before = await head.boundingBox();
  const group = page.locator('.ds-disclosures');
  const groupBefore = (await group.boundingBox())!;
  await head.click();
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('heutige Werte');
  expect(await head.boundingBox(), 'the head stays where it was').toEqual(before);
  const groupAfter = (await group.boundingBox())!;
  expect(groupAfter.x).toBe(groupBefore.x);
  expect(groupAfter.width).toBe(groupBefore.width);
  expect(groupAfter.y, 'only what follows moves down').toBeGreaterThan(groupBefore.y);
  expect(await page.locator('.ds-disclosure').first().locator('.ds-disclosure__chev').evaluate((c) => getComputedStyle(c).rotate)).toBe('180deg');
  await head.press('Enter');
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  expect((await group.boundingBox())!.y).toBeCloseTo(groupBefore.y, 0);
});

test('a group is one box with separators; a closed box alone takes the hover with its radius', async ({ page }, info) => {
  const group = page.locator('.ds-disclosures');
  await expect(group.locator('> .ds-disclosure')).toHaveCount(3);
  const radius = (sel: string, pseudo?: string) => page.locator(sel).first().evaluate((el, pseudo) => parseFloat(getComputedStyle(el, pseudo ?? null).borderTopLeftRadius), pseudo);
  const box = await radius('.ds-disclosure');
  const inner = await group.locator('> .ds-disclosure').first().evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  expect(inner, 'a disclosure in a group is no box of its own').toBe(0);
  // Alone and closed: the surface is the whole box
  const alone = page.locator('.ds-disclosure').first().locator('.ds-disclosure__head');
  const s = await alone.evaluate((el) => { const a = getComputedStyle(el, '::after'); return { inset: parseFloat(a.top), r: parseFloat(a.borderTopLeftRadius) }; });
  expect(s).toEqual({ inset: 0, r: box });
  // In the group: 6 inside, concentric
  const g = await group.locator('.ds-disclosure__head').first().evaluate((el) => { const a = getComputedStyle(el, '::after'); return { inset: parseFloat(a.left), r: parseFloat(a.borderTopLeftRadius) }; });
  expect(g.inset).toBe(6);
  expect(g.r).toBe(box - 6);
  if (mouse(info)) {
    await group.locator('.ds-disclosure__head').nth(1).hover();
    const bg = await group.locator('.ds-disclosure__head').nth(1).evaluate((el) => getComputedStyle(el, '::after').backgroundColor);
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
  }
  const findings = await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', 'tap-target'] }));
  expect(findings.filter((f) => f.check === 'ds-hover-radius')).toEqual([]);
});

test('audit ds-hover-radius finds a surface that runs into the corner with another rounding', async ({ page }) => {
  await page.addStyleTag({ content: '.ds-disclosures .ds-disclosure__head::after { inset: 2px; border-radius: 12px; }' });
  const findings = await auditPage(page, designAudit({ axe: false, skip: ['layout-shift', 'tap-target'] }));
  expect(findings.some((f) => f.check === 'ds-hover-radius')).toBe(true);
});
