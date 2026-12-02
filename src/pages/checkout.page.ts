
import { type Locator, type Page, expect } from '@playwright/test';
import type { Customer } from '../data/customers';
import { parseCents } from '../utils/price';
import { SecuredPage } from './secured.page';

export type CheckoutStep =
  | 'Checkout: Your Information'
  | 'Checkout: Overview'
  | 'Checkout: Complete!';

export type OrderSummaryCents = {
  subtotal: number;
  tax: number;
  total: number;
};

export class CheckoutPage extends SecuredPage {
  protected readonly path = '/checkout-step-one.html';
  protected readonly expectedTitle = 'Checkout: Your Information';

  private readonly firstNameInput: Locator;
  private readonly lastNameInput: Locator;
  private readonly postalCodeInput: Locator;
  private readonly continueAction: Locator;
  private readonly cancelAction: Locator;
  private readonly validationError: Locator;
  private readonly subtotal: Locator;
  private readonly tax: Locator;
  private readonly total: Locator;
  private readonly finishAction: Locator;
  private readonly confirmationHeader: Locator;
  private readonly confirmationText: Locator;
  private readonly returnHomeAction: Locator;

  constructor(page: Page) {
    super(page);

    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueAction = page.getByTestId('continue');
    this.cancelAction = page.getByTestId('cancel');
    this.validationError = page.getByTestId('error');
    this.subtotal = page.getByTestId('subtotal-label');
    this.tax = page.getByTestId('tax-label');
    this.total = page.getByTestId('total-label');
    this.finishAction = page.getByTestId('finish');
    this.confirmationHeader = page.getByTestId('complete-header');
    this.confirmationText = page.getByTestId('complete-text');
    this.returnHomeAction = page.getByTestId('back-to-products');
  }

  get firstName(): Locator { return this.firstNameInput; }
  get lastName(): Locator { return this.lastNameInput; }
  get postalCode(): Locator { return this.postalCodeInput; }
  get error(): Locator { return this.validationError; }
  get subtotalLabel(): Locator { return this.subtotal; }
  get taxLabel(): Locator { return this.tax; }
  get totalLabel(): Locator { return this.total; }
  get completeHeader(): Locator { return this.confirmationHeader; }
  get completeText(): Locator { return this.confirmationText; }

  async fillCustomerInfo(customer: Customer): Promise<void> {
    await this.firstNameInput.fill(customer.firstName);
    await this.lastNameInput.fill(customer.lastName);
    await this.postalCodeInput.fill(customer.postalCode);
  }

  async submitCustomerInfo(customer: Customer): Promise<void> {
    await this.fillCustomerInfo(customer);
    await this.continueAction.click();
  }

  async finish(): Promise<void> {
    await this.finishAction.click();
  }

  async cancel(): Promise<void> {
    await this.cancelAction.click();
  }

  async returnHome(): Promise<void> {
    await this.returnHomeAction.click();
  }

  async summaryCents(): Promise<OrderSummaryCents> {
    const [subtotalText, taxText, totalText] = await Promise.all([
      this.subtotal.innerText(),
      this.tax.innerText(),
      this.total.innerText(),
    ]);

    return {
      subtotal: parseCents(subtotalText),
      tax: parseCents(taxText),
      total: parseCents(totalText),
    };
  }

  async expectOnStep(title: CheckoutStep): Promise<void> {
    await expect(this.title).toHaveText(title);
  }
}
