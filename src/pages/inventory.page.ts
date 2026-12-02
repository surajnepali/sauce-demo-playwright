import { type Locator, type Page, expect } from '@playwright/test';
import type { Product } from '../data/products';
import { parseCents } from '../utils/price';
import { SecuredPage } from './secured.page';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends SecuredPage {
  protected readonly path = '/inventory.html';
  protected readonly expectedTitle = 'Products';

  readonly names: Locator;
  readonly sortDropdown: Locator;

  constructor(page: Page) {
    super(page);
    this.names = page.getByTestId('inventory-item-name');
    this.sortDropdown = page.getByTestId('product-sort-container');
  }

  addToCartButton(product: Product): Locator {
    return this.page.getByTestId(`add-to-cart-${product.id}`);
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.id}`);
  }

  async addToCart(...products: Product[]): Promise<void> {
    for (const product of products) {
      await this.addToCartButton(product).click();
      await expect(this.removeButton(product)).toBeVisible(); // button flips once the add registered
    }
  }

  async removeFromCart(product: Product): Promise<void> {
    await this.removeButton(product).click();
    await expect(this.addToCartButton(product)).toBeVisible();
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortDropdown.selectOption(option);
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