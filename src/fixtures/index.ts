/**
 * Custom Playwright fixtures: the single entry point every spec imports `test` and `expect` from.
 *
 * Why this file exists
 * --------------------
 * Playwright fixtures give each test its own fresh, ready-made objects and clean them up afterwards.
 * Here they do three jobs:
 *   1. Create the page objects, so specs never call `new LoginPage(page)` themselves.
 *   2. Collect browser-side errors and attach them to failing tests (the `diagnostics` auto fixture).
 *   3. Provide a `loggedOut` option for tests that must start without a session.
 *
 * Usage in a spec:
 *   import { test, expect } from '../../src/fixtures';
 *   test('...', async ({ inventoryPage, cartPage }) => { ... });
 */
import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { InventoryPage } from '../pages/inventory.page';
import { CartPage } from '../pages/cart.page';
import { CheckoutPage } from '../pages/checkout.page';

/** The fixtures we add on top of Playwright's built-in ones (`page`, `context`, ...). */
type Fixtures = {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  /**
   * Auto fixture (runs for every test without being requested).
   * Collects browser console errors, page errors and failed requests,
   * and attaches them to the report when a test fails. Returns nothing, hence `void`.
   */
  diagnostics: void;
};

export const test = base.extend<Fixtures>({
  // --- Page object fixtures ---------------------------------------------------------------
  // Each one wraps the test's own `page`, so every test gets its own isolated page objects.
  // A fixture is created only when a test asks for it, so unused ones cost nothing.
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),

  // --- Failure diagnostics ----------------------------------------------------------------
  // A screenshot shows WHAT the page looked like; this shows WHY (JS errors, blocked requests).
  diagnostics: [
    async ({ page, browser }, use, testInfo) => {
      const runtimeMetadata = {
        browser: browser.browserType().name(),
        browserVersion: browser.version(),
        playwrightVersion: require('@playwright/test/package.json').version,
        nodeVersion: process.version,
        platform: `${process.platform}-${process.arch}`,
        environment: process.env.TEST_ENV ?? 'demo',
        baseUrl: testInfo.project.use.baseURL
          ?? process.env.BASE_URL
          ?? 'not recorded',
      };

      await testInfo.attach('execution-metadata', {
        body: Buffer.from(JSON.stringify(runtimeMetadata, null, 2)),
        contentType: 'application/json',
      });

      const events: string[] = [];

      page.on('console', (message) =>
        message.type() === 'error' &&
        events.push(`[console.error] ${message.text()}`)
      );

      page.on('pageerror', (error) =>
        events.push(`[pageerror] ${error.message}`)
      );

      page.on('requestfailed', (request) =>
        events.push(
          `[requestfailed] ${request.method()} ${request.url()} - ${request.failure()?.errorText}`
        )
      );

      await use();

      if (testInfo.status !== testInfo.expectedStatus) {
        await testInfo.attach('failure-context', {
          body: [
            `URL at failure: ${page.url()}`,
            '',
            ...(events.length ? events : ['No browser errors captured']),
          ].join('\n'),
          contentType: 'text/plain',
        });
      }
    },
    { auto: true },
  ],
});

/**
 * Option for tests that must start LOGGED OUT (login screen, access-control checks).
 *
 * By default every browser project loads a saved session (see `storageState` in playwright.config.ts).
 * Spreading this into `test.use(loggedOut)` replaces that session with an empty one
 * (no cookies, no localStorage) for the whole file:
 *   test.use(loggedOut);
 */
export const loggedOut = { storageState: { cookies: [], origins: [] } };

// Re-exported so specs need only one import line for both `test` and `expect`.
export { expect };