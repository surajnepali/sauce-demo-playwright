import { type Locator, type Page, expect } from '@playwright/test';
import type { Product } from '../data/products';
import { BasePage } from './base.page';

/**
 * Base for every page shown after login. They all share the same header
 * (title, cart link/badge, burger menu) and the same product-card markup,
 * so those locators and actions live here once instead of in each page.
 */
export abstract class SecuredPage extends BasePage {
  /** Text of the page heading that proves this page is showing, e.g. 'Your Cart'. */
  protected abstract readonly expectedTitle: string;

  readonly title: Locator;
  readonly items: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutLink = page.getByTestId('logout-sidebar-link');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.title).toHaveText(this.expectedTitle);
  }

  /** The product card (inventory, cart or checkout overview) for one product, matched by exact name. */
  item(product: Product): Locator {
    return this.items.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(product.name, { exact: true }),
    });
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async logout(): Promise<void> {
    await this.menuButton.click();
    await this.logoutLink.click();
  }
}