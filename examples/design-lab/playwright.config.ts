import { defineConfig, type Project } from '@playwright/test';

declare const process: { env: Record<string, string | undefined> }; // Node, without @types/node

// The device matrix: iPhone and iPad sizes in WebKit (the engine of every iOS browser), desktop in
// Chromium and Firefox. Each project runs every test of e2e/; the tests read hasTouch to decide
// what applies (44 px targets and drag only on touch, the sidebar from the wide breakpoint).
// Port: LAB_PORT (default 4740). The built lab is served by vite preview; nothing else is needed.
const port = Number(process.env.LAB_PORT ?? 4740);

const webkit = (name: string, width: number, height: number, mobile: boolean): Project => ({
  name,
  use: { browserName: 'webkit', viewport: { width, height }, deviceScaleFactor: mobile ? 3 : 2, isMobile: mobile, hasTouch: true },
});
const desktop = (name: string, browserName: 'chromium' | 'firefox', width: number, height: number): Project => ({
  name,
  use: { browserName, viewport: { width, height }, deviceScaleFactor: browserName === 'firefox' ? 1 : 2, hasTouch: false },
});

export const DEVICES: Project[] = [
  webkit('iphone-402', 402, 874, true),
  webkit('iphone-375', 375, 667, true),
  webkit('iphone-320', 320, 568, true),
  webkit('ipad-820-portrait', 820, 1180, false),
  webkit('ipad-1180-landscape', 1180, 820, false),
  webkit('ipad-1024-portrait', 1024, 1366, false),
  desktop('desktop-chromium-1440', 'chromium', 1440, 900),
  desktop('desktop-chromium-1920', 'chromium', 1920, 1080),
  desktop('desktop-chromium-2560', 'chromium', 2560, 1440),
  desktop('desktop-firefox-1440', 'firefox', 1440, 900),
];

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: Number(process.env.LAB_WORKERS ?? 4),
  retries: 0,
  timeout: 60_000,
  reporter: process.env.CI ? 'line' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${port}/`,
    locale: 'de-CH',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: DEVICES,
  webServer: {
    command: `pnpm registry-check && pnpm build && pnpm preview --port ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
