import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/login.page';
import { users } from '../../src/data/users';
import { storageStateFor } from '../../src/utils/paths';

// Runs once per browser project (setup-chromium, setup-firefox, setup-webkit), each in its own browser.
setup('authenticate the standard user once and save the session', async ({ page }, testInfo) => {
  const browser = testInfo.project.name.replace('setup-', '');

  const login = new LoginPage(page);
  await login.goto();
  await login.login(users.standard);
  await expect(page).toHaveURL(/inventory\.html/);
  await page.context().storageState({ path: storageStateFor(browser) });
});