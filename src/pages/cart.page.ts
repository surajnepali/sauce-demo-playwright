
import { type Locator, type Page } from '@playwright/test';
import type { Product } from '../data/products';
import { SecuredPage } from './secured.page';

export class CartPage extends SecuredPage {
  protected readonly path = '/cart.html';
  protected readonly expectedTitle = 'Your Cart';

  private readonly checkoutAction: Locator;
  private readonly continueShoppingAction: Locator;

  constructor(page: Page) {
    super(page);

    this.checkoutAction = page.getByTestId('checkout');
    this.continueShoppingAction = page.getByTestId('continue-shopping');
  }

  get checkoutButton(): Locator {
    return this.checkoutAction;
  }

  get continueShoppingButton(): Locator {
    return this.continueShoppingAction;
  }

  quantityOf(product: Product): Locator {
    return this.item(product).getByTestId('item-quantity');
  }

  priceOf(product: Product): Locator {
    return this.item(product).getByTestId('inventory-item-price');
  }

  async remove(product: Product): Promise<void> {
    await this.page.getByTestId(`remove-${product.id}`).click();
  }

  async checkout(): Promise<void> {
    await this.checkoutAction.click();
  }

  async continueShopping(): Promise<void> {
    await this.continueShoppingAction.click();
  }
}
