#!/usr/bin/env node
// Screenshots of the screen templates (content/examples/templates, demo data only) for the docs:
// each template on a phone (390 × 844) and a desktop (1440 × 900), light and dark, at device
// scale 2, as AVIF and WebP in public/screens/. Also measures the shell's margins at each
// breakpoint (the layout diagram). Writes src/visuals/screens.json with sizes and measures.
//
//   pnpm build && node scripts/screens.mjs        (needs Playwright's Chromium and libvips' `vips`)
//
// The other brands get the phone screens too (AVIF only, `<id>-phone-<brand>-<theme>.avif`): the
// landing page's phone follows the brand switch. The desktop screens in BRANDED_DESKTOP (the
// landing page's templates tile) as well (`<id>-desktop-<brand>-<theme>.avif`, src/shot.tsx).
//
// Re-run after a change to the templates or the shell and commit public/screens and screens.json.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './lib/static-server.mjs';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.SITE_BASE ?? '/app-foundation/';
const out = join(site, 'public', 'screens');
const DEVICES = { phone: { width: 390, height: 844, mobile: true }, desktop: { width: 1440, height: 900, mobile: false } };
const THEMES = ['light', 'dark'];
/** The widths the margin diagram measures: below narrow, the phone, tablet, desk, wide, xwide. */
const WIDTHS = [320, 390, 744, 900, 1240, 1600];
/** Pixel width of each stored image: the phone at its full scale 2, the desktop at 1920 (sharp at its shown width). */
const STORE_W = { phone: 780, desktop: 1920 };

const templates = readdirSync(join(site, 'content', 'examples', 'templates')).filter((f) => f.endsWith('.tsx')).map((f) => {
  const src = readFileSync(join(site, 'content', 'examples', 'templates', f), 'utf8');
  return { id: f.replace(/\.tsx$/, ''), title: /^\/\/ title: (.+)$/m.exec(src)?.[1] ?? f };
});

const { chromium } = await import('playwright');
const browser = await chromium.launch({ args: ['--lang=de-CH'], env: { ...process.env, LANG: 'de_CH.UTF-8', LANGUAGE: 'de_CH' } });
const server = await startServer({ port: 0, base });
const origin = `http://127.0.0.1:${server.address().port}${base}`;
const tmp = mkdtempSync(join(tmpdir(), 'screens-'));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const BRANDS = ['paper', 'omni', 'acme'];
/** Desktop screens also captured in the other brands (keep in step with src/shot.tsx). */
const BRANDED_DESKTOP = ['overview'];

async function open(width, height, mobile, theme, deviceScaleFactor, brand = 'finance') {
  // de-CH: native date and number inputs show the format the examples are written for
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', colorScheme: theme, locale: 'de-CH' });
  await ctx.addInitScript(([t]) => { localStorage.setItem('docs.theme', t); if (!localStorage.getItem('docs.brand')) localStorage.setItem('docs.brand', 'finance'); }, [theme]);
  if (brand !== 'finance') {
    // The brand switch on the home page applies and stores the brand with its presets
    const page = await ctx.newPage();
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.click(`[data-brand-card="${brand}"]`);
    await page.waitForTimeout(800);
    await page.close();
  }
  return ctx;
}

async function settle(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

const shots = [];
for (const t of templates) for (const [device, d] of Object.entries(DEVICES)) for (const theme of THEMES) {
  const ctx = await open(d.width, d.height, d.mobile, theme, 2);
  const page = await ctx.newPage();
  await settle(page, `${origin}frame/?ex=${encodeURIComponent(`templates/${t.id}`)}`);
  const png = join(tmp, `${t.id}-${device}-${theme}.png`);
  await page.screenshot({ path: png });
  await ctx.close();
  const name = `${t.id}-${device}-${theme}`;
  const w = STORE_W[device], h = Math.round((d.height / d.width) * w);
  const scaled = join(tmp, `${name}-s.png`);
  execFileSync('vips', ['thumbnail', png, scaled, String(w), '--height', String(h), '--size', 'down']);
  execFileSync('vips', ['copy', scaled, join(out, `${name}.avif[Q=55,effort=6]`)]);
  execFileSync('vips', ['copy', scaled, join(out, `${name}.webp[Q=82,effort=6]`)]);
  shots.push({ template: t.id, title: t.title, device, theme, width: w, height: h, cssWidth: d.width, cssHeight: d.height,
    avif: statSync(join(out, `${name}.avif`)).size, webp: statSync(join(out, `${name}.webp`)).size });
  console.log(`screens: ${name}`);
}

// The phone screens in the other brands (the landing page's phone), and the desktop screens in
// BRANDED_DESKTOP (the landing page's templates tile)
const branded = [...templates.map((t) => [t.id, 'phone']), ...templates.filter((t) => BRANDED_DESKTOP.includes(t.id)).map((t) => [t.id, 'desktop'])];
for (const [id, device] of branded) for (const brand of BRANDS) for (const theme of THEMES) {
  const d = DEVICES[device];
  const ctx = await open(d.width, d.height, d.mobile, theme, 2, brand);
  const page = await ctx.newPage();
  await settle(page, `${origin}frame/?ex=${encodeURIComponent(`templates/${id}`)}`);
  const png = join(tmp, `${id}-${device}-${brand}-${theme}.png`);
  await page.screenshot({ path: png });
  await ctx.close();
  const name = `${id}-${device}-${brand}-${theme}`;
  const scaled = join(tmp, `${name}-s.png`);
  execFileSync('vips', ['thumbnail', png, scaled, String(STORE_W[device]), '--height', String(Math.round((d.height / d.width) * STORE_W[device])), '--size', 'down']);
  execFileSync('vips', ['copy', scaled, join(out, `${name}.avif[Q=55,effort=6]`)]);
  console.log(`screens: ${name}`);
}

// The shell's margins: sidebar, page pad on each side and the content block, per width
const margins = [];
for (const width of WIDTHS) {
  const mobile = width < 900;
  const ctx = await open(width, 900, mobile, 'light', 1);
  const page = await ctx.newPage();
  await settle(page, `${origin}frame/?ex=templates/list`);
  margins.push({ width, ...(await page.evaluate(() => {
    const r = (s) => document.querySelector(s)?.getBoundingClientRect() ?? null;
    const side = r('.ds-sidebar'), block = r('.ds-content section'), tabs = r('.ds-tabbar'), title = r('.ds-largetitle h1');
    const vw = document.documentElement.clientWidth;
    return { sidebar: side ? Math.round(side.width) : 0, left: Math.round((block?.left ?? 0) - (side?.right ?? 0)), right: Math.round(vw - (block?.right ?? vw)),
      block: Math.round(block?.width ?? 0), title: Math.round(title?.left ?? 0), tabbar: !!tabs && tabs.height > 0 };
  })) });
  await ctx.close();
}

server.close();
await browser.close();
rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(site, 'src', 'visuals', 'screens.json'), `${JSON.stringify({ $comment: 'Written by scripts/screens.mjs; images in public/screens/.', templates, shots, margins }, null, 2)}\n`);
const total = shots.reduce((s, x) => s + x.avif + x.webp, 0);
console.log(`screens: ${shots.length} shots (${Math.round(total / 1024)} KB), margins at ${WIDTHS.join(', ')}`);
