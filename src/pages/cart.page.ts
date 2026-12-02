import { type Locator, type Page } from '@playwright/test';
import type { Product } from '../data/products';
import { SecuredPage } from './secured.page';

export class CartPage extends SecuredPage {
  protected readonly path = '/cart.html';
  protected readonly expectedTitle = 'Your Cart';

  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.checkoutButton = page.getByTestId('checkout');
    this.continueShoppingButton = page.getByTestId('continue-shopping');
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

  async remove(product: Product): Promise<void> {
    await this.removeButton(product).click();
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}