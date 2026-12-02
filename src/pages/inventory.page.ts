
import { type Locator, type Page, expect } from '@playwright/test';
import type { Product } from '../data/products';
import { parseCents } from '../utils/price';
import { SecuredPage } from './secured.page';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends SecuredPage {
  protected readonly path = '/inventory.html';
  protected readonly expectedTitle = 'Products';

  private readonly productNames: Locator;
  private readonly productSort: Locator;

  constructor(page: Page) {
    super(page);

    this.productNames = page.getByTestId('inventory-item-name');
    this.productSort = page.getByTestId('product-sort-container');
  }

  get names(): Locator {
    return this.productNames;
  }

  get sortDropdown(): Locator {
    return this.productSort;
  }

  addToCartButton(product: Product): Locator {
    return this.page.getByTestId(`add-to-cart-${product.id}`);
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.id}`);
  }

  /** Adds one or more products to the cart. */
  async addToCart(...products: Product[]): Promise<void> {
    for (const product of products) {
      await this.addToCartButton(product).click();
      await expect(this.removeButton(product)).toBeVisible();
    }
  }

  /** Removes a product from the cart. */
  async removeFromCart(product: Product): Promise<void> {
    await this.removeButton(product).click();
    await expect(this.addToCartButton(product)).toBeVisible();
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.productSort.selectOption(option);
  }

  async displayedNames(): Promise<string[]> {
    return this.productNames.allTextContents();
  }

  async displayedPricesCents(): Promise<number[]> {
    const texts = await this.page
      .getByTestId('inventory-item-price')
      .allTextContents();

    return texts.map(parseCents);
  }
}
