import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';   // loads + validates .env.demo (or $ENV_FILE)
import { storageStateFor } from './src/utils/paths';

const isCI = !!process.env.CI;

/** Browser project name -> Playwright device descriptor. */
const BROWSERS = { chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari' } as const;

export default defineConfig({
  testDir: './tests',
  outputDir: 'reports/test-results',

  // Every test is independent (fresh browser context, cart lives in context storage),
  // so the whole suite can run in parallel.
  fullyParallel: true,
  forbidOnly: isCI,                       // fail CI if someone commits test.only
  retries: isCI ? 1 : 0,                  // 1 retry in CI to *detect* flakiness, not hide it
  workers: isCI ? 2 : undefined,
  // Shown in the HTML report and written to results.json (used by the execution summary).
  metadata: { environment: env.name, baseUrl: env.baseUrl },
  timeout: 30_000,
  expect: { timeout: 5_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ...(isCI ? [['github'] as ['github']] : []),
  ],

  use: {
    baseURL: env.baseUrl,
    testIdAttribute: 'data-test',         // SauceDemo uses data-test, not data-testid
    trace: 'on-first-retry',              // full trace when a retry happens (CI)
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },

  projects: Object.entries(BROWSERS).flatMap(([browser, device]) => [
    // Logs in once in THIS browser and saves the session. One per browser, so a CI job that
    // installs only Firefox never needs Chromium.
    {
      name: `setup-${browser}`,
      testMatch: /auth\.setup\.ts/,
      use: { ...devices[device] },
    },
    {
      name: browser,
      use: { ...devices[device], storageState: storageStateFor(browser) },
      dependencies: [`setup-${browser}`],
      testIgnore: /auth\.setup\.ts/,
    },
  ]),
});
