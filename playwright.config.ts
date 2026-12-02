
import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';
import { storageStateFor } from './src/utils/paths';

const isCI = ['true', '1'].includes(
  (process.env.CI ?? '').toLowerCase()
);

/** Browser project name -> Playwright device descriptor. */
const BROWSERS = {
  chromium: 'Desktop Chrome',
  firefox: 'Desktop Firefox',
  webkit: 'Desktop Safari',
} as const;

const configuredWorkers = process.env.PW_WORKERS
  ? Number(process.env.PW_WORKERS)
  : undefined;

if (
  configuredWorkers !== undefined &&
  (!Number.isSafeInteger(configuredWorkers) || configuredWorkers < 1)
) {
  throw new Error(
    `Invalid PW_WORKERS value "${process.env.PW_WORKERS}". Set it to a positive integer.`
  );
}

export default defineConfig({
  testDir: './tests',

  outputDir: 'reports/test-results',
  preserveOutput: 'failures-only',

  // Tests must be independent and parallel-safe.
  fullyParallel: true,

  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: configuredWorkers ?? (isCI ? 2 : undefined),

  metadata: {
    environment: env.name,
    baseUrl: env.baseUrl,
  },

  timeout: 30_000,

  expect: {
    timeout: 5_000,
  },

  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'reports/html',
      open: 'never',
    }],
    ['json', {
      outputFile: 'reports/results.json',
    }],
    ['junit', {
      outputFile: 'reports/junit.xml',
    }],
    ...(isCI ? [['github'] as ['github']] : []),
  ],

  use: {
    baseURL: env.baseUrl,

    testIdAttribute: 'data-test',

    actionTimeout: 10_000,
    navigationTimeout: 15_000,

    // Keep diagnostic artifacts for failed tests.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: Object.entries(BROWSERS).flatMap(
    ([browser, device]) => [
      {
        name: `setup-${browser}`,
        testMatch: /auth\.setup\.ts/,
        use: {
          ...devices[device],
        },
      },
      {
        name: browser,
        use: {
          ...devices[device],
          storageState: storageStateFor(browser),
        },
        dependencies: [`setup-${browser}`],
        testIgnore: /auth\.setup\.ts/,
      },
    ]
  ),
});
