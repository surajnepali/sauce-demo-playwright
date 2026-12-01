import { type Locator, type Page, expect } from '@playwright/test';
import type { Product } from '../data/products';
import { parseCents } from '../utils/price';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage {
  readonly title: Locator;
  readonly items: Locator;
  readonly names: Locator;
  readonly cartBadge: Locator;
  readonly cartLink: Locator;
  readonly sortDropdown: Locator;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.names = page.getByTestId('inventory-item-name');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.sortDropdown = page.getByTestId('product-sort-container');
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutLink = page.getByTestId('logout-sidebar-link');
  }

  async goto() {
    await this.page.goto('/inventory.html');
    await expect(this.title).toHaveText('Products');
  }

  /** The card for one product, scoped by its name. */
  item(product: Product): Locator {
    return this.items.filter({ has: this.page.getByTestId('inventory-item-name').getByText(product.name, { exact: true }) });
  }

  addToCartButton(product: Product): Locator {
    return this.page.getByTestId(`add-to-cart-${product.id}`);
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.id}`);
  }

  async addToCart(...products: Product[]) {
    for (const product of products) {
      await this.addToCartButton(product).click();
      await expect(this.removeButton(product)).toBeVisible(); // button flips once the add registered
    }
  }

  async removeFromCart(product: Product) {
    await this.removeButton(product).click();
    await expect(this.addToCartButton(product)).toBeVisible();
  }

  async sortBy(option: SortOption) {
    await this.sortDropdown.selectOption(option);
  }

  async openCart() {
    await this.cartLink.click();
  }

  async logout() {
    await this.menuButton.click();
    await this.logoutLink.click();
  }

  /** Names in the order currently displayed. Call after a web-first assertion so the list has settled. */
  async displayedNames(): Promise<string[]> {
    return this.names.allTextContents();
  }

  async displayedPricesCents(): Promise<number[]> {
    const texts = await this.page.getByTestId('inventory-item-price').allTextContents();
    return texts.map(parseCents);
  }
}
