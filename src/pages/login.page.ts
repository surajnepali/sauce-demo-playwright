
import { type Locator, type Page, expect } from '@playwright/test';
import type { User } from '../data/users';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  protected readonly path = '/';

  private readonly usernameInput: Locator;
  private readonly passwordInput: Locator;
  private readonly submitButton: Locator;
  private readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page);

    this.usernameInput = page.getByTestId('username');
    this.passwordInput = page.getByTestId('password');
    this.submitButton = page.getByTestId('login-button');
    this.errorMessage = page.getByTestId('error');
  }

  get username(): Locator {
    return this.usernameInput;
  }

  get loginButton(): Locator {
    return this.submitButton;
  }

  get error(): Locator {
    return this.errorMessage;
  }

  async expectLoaded(): Promise<void> {
    await expect(this.submitButton).toBeVisible();
  }

  /** Enters credentials and submits the login form. */
  async login(user: Pick<User, 'username' | 'password'>): Promise<void> {
    await this.usernameInput.fill(user.username);
    await this.passwordInput.fill(user.password);
    await this.submitButton.click();
  }
}
