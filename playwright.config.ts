import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';   // loads + validates .env.demo (or $ENV_FILE)
import { STORAGE_STATE } from './src/utils/paths';

const isCI = !!process.env.CI;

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

  projects: [
    // Logs in once and saves the session; browser projects reuse it.
    { name: 'setup', testMatch: /auth\.setup\.ts/ },

    ...(['chromium', 'firefox', 'webkit'] as const).map((browser) => ({
      name: browser,
      use: {
        ...devices[{ chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari' }[browser]],
        storageState: STORAGE_STATE,
      },
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.ts/,
    })),
  ],
});
