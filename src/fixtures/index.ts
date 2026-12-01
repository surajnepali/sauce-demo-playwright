import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { InventoryPage } from '../pages/inventory.page';
import { CartPage } from '../pages/cart.page';
import { CheckoutPage } from '../pages/checkout.page';

type Fixtures = {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  /** Auto fixture: collects browser-side problems and attaches them to failing tests. */
  diagnostics: void;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),

  diagnostics: [
    async ({ page }, use, testInfo) => {
      const events: string[] = [];
      page.on('console', (m) => m.type() === 'error' && events.push(`[console.error] ${m.text()}`));
      page.on('pageerror', (e) => events.push(`[pageerror] ${e.message}`));
      page.on('requestfailed', (r) => events.push(`[requestfailed] ${r.method()} ${r.url()} - ${r.failure()?.errorText}`));

      await use();

      if (testInfo.status !== testInfo.expectedStatus) {
        await testInfo.attach('failure-context', {
          body: [`URL at failure: ${page.url()}`, '', ...(events.length ? events : ['No browser errors captured'])].join('\n'),
          contentType: 'text/plain',
        });
      }
    },
    { auto: true },
  ],
});

/** Tests that must start logged out (login screen, auth guards). */
export const loggedOut = { storageState: { cookies: [], origins: [] } };

export { expect };
