import { type Locator, type Page, expect } from '@playwright/test';
import type { Product } from '../data/products';

export class CartPage {
  readonly title: Locator;
  readonly items: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
  }

  async goto() {
    await this.page.goto('/cart.html');
    await expect(this.title).toHaveText('Your Cart');
  }

  item(product: Product): Locator {
    return this.items.filter({ has: this.page.getByTestId('inventory-item-name').getByText(product.name, { exact: true }) });
  }

  quantityOf(product: Product): Locator {
    return this.item(product).getByTestId('item-quantity');
  }

  priceOf(product: Product): Locator {
    return this.item(product).getByTestId('inventory-item-price');
  }

  removeButton(product: Product): Locator {
    return this.page.getByTestId(`remove-${product.id}`);
  }

  async remove(product: Product) {
    await this.removeButton(product).click();
  }

  async checkout() {
    await this.checkoutButton.click();
  }
}
