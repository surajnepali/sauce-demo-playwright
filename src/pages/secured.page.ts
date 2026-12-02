
import { type Locator, type Page, expect } from '@playwright/test';
import type { Product } from '../data/products';
import { BasePage } from './base.page';

/** Shared behaviour for authenticated SauceDemo pages. */
export abstract class SecuredPage extends BasePage {
  protected abstract readonly expectedTitle: string;

  private readonly pageTitle: Locator;
  private readonly productCards: Locator;
  private readonly shoppingCartLink: Locator;
  private readonly shoppingCartBadge: Locator;
  private readonly menuButton: Locator;
  private readonly logoutMenuLink: Locator;

  constructor(page: Page) {
    super(page);

    this.pageTitle = page.getByTestId('title');
    this.productCards = page.getByTestId('inventory-item');
    this.shoppingCartLink = page.getByTestId('shopping-cart-link');
    this.shoppingCartBadge = page.getByTestId('shopping-cart-badge');
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutMenuLink = page.getByTestId('logout-sidebar-link');
  }

  get title(): Locator {
    return this.pageTitle;
  }

  get items(): Locator {
    return this.productCards;
  }

  get cartBadge(): Locator {
    return this.shoppingCartBadge;
  }

  async expectLoaded(): Promise<void> {
    await expect(this.pageTitle).toHaveText(this.expectedTitle);
  }

  /** Finds a product card by its exact name. */
  item(product: Product): Locator {
    return this.productCards.filter({
      has: this.page.getByTestId('inventory-item-name')
        .getByText(product.name, { exact: true }),
    });
  }

  async openCart(): Promise<void> {
    await this.shoppingCartLink.click();
  }

  async logout(): Promise<void> {
    await this.menuButton.click();
    await this.logoutMenuLink.click();
  }
}
