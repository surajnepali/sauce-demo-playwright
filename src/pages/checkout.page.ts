import { type Locator, type Page, expect } from '@playwright/test';
import type { Customer } from '../data/customers';
import { parseCents } from '../utils/price';

/** Covers the three checkout screens: info (step one), overview (step two) and complete. */
export class CheckoutPage {
  readonly title: Locator;
  // step one
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly error: Locator;
  // step two
  readonly items: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;
  // complete
  readonly completeHeader: Locator;
  readonly completeText: Locator;
  readonly backHomeButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.cancelButton = page.getByTestId('cancel');
    this.error = page.getByTestId('error');

    this.items = page.getByTestId('inventory-item');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');

    this.completeHeader = page.getByTestId('complete-header');
    this.completeText = page.getByTestId('complete-text');
    this.backHomeButton = page.getByTestId('back-to-products');
  }

  async fillCustomerInfo(customer: Customer) {
    await this.firstName.fill(customer.firstName);
    await this.lastName.fill(customer.lastName);
    await this.postalCode.fill(customer.postalCode);
  }

  async submitCustomerInfo(customer: Customer) {
    await this.fillCustomerInfo(customer);
    await this.continueButton.click();
  }

  async finish() {
    await this.finishButton.click();
  }

  /** Reads the order summary as numbers (cents) so tests can assert on arithmetic. */
  async summaryCents() {
    const [subtotal, tax, total] = await Promise.all([
      this.subtotalLabel.innerText(),
      this.taxLabel.innerText(),
      this.totalLabel.innerText(),
    ]);
    return { subtotal: parseCents(subtotal), tax: parseCents(tax), total: parseCents(total) };
  }

  async expectOnStep(title: 'Checkout: Your Information' | 'Checkout: Overview' | 'Checkout: Complete!') {
    await expect(this.title).toHaveText(title);
  }
}
