
import { type Page } from '@playwright/test';

/**
 * Shared contract for every page object.
 *
 * goto() is the Template Method: navigation is always followed
 * by the subclass-specific expectLoaded() check.
 */
export abstract class BasePage {
  protected abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  /** Confirms that this particular page is ready for interaction. */
  abstract expectLoaded(): Promise<void>;

  /** Navigates and verifies that the page is ready. */
  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.expectLoaded();
  }
}
