import { type Page } from '@playwright/test';

/**
 * Root of the page-object hierarchy.
 *
 * Template Method pattern: `goto()` fixes the algorithm (navigate, then confirm the page loaded)
 * and each subclass supplies only the parts that differ (`path` and `expectLoaded`).
 * Subclasses therefore never re-implement navigation.
 *
 *   BasePage
 *    |- LoginPage            (public page, no header)
 *    `- SecuredPage          (logged-in pages: shared header + product card locator)
 *        |- InventoryPage
 *        |- CartPage
 *        `- CheckoutPage
 */
export abstract class BasePage {
  /** URL path relative to `baseURL`, e.g. '/cart.html'. */
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** Asserts the page is ready, using a page-specific web-first assertion (no sleeps). */
  abstract expectLoaded(): Promise<void>;

  /** Navigates to this page and waits until it is actually usable. Shared by every page. */
  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.expectLoaded();
  }
}