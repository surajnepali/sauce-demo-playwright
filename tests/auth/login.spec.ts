import { test, expect, loggedOut } from '../../src/fixtures';
import { users, invalidUser } from '../../src/data/users';

test.use(loggedOut); // these tests must start on the login screen

test.describe('Login', () => {
  test('TC-LOGIN-001 valid user lands on the inventory page', { tag: ['@smoke', '@auth'] }, async ({ loginPage, inventoryPage, page }) => {
    await loginPage.goto();
    await loginPage.login(users.standard);

    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.title).toHaveText('Products');
  });

  test('TC-LOGIN-002 locked-out user is rejected with a clear message', { tag: ['@smoke', '@auth', '@negative'] }, async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.login(users.lockedOut);

    await expect(loginPage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TC-LOGIN-003 unknown user / wrong password is rejected', { tag: ['@auth', '@negative'] }, async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.login(invalidUser);

    await expect(loginPage.error).toHaveText('Epic sadface: Username and password do not match any user in this service');
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TC-LOGIN-004 empty username is rejected', { tag: ['@auth', '@negative'] }, async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login({ username: '', password: users.standard.password });

    await expect(loginPage.error).toHaveText('Epic sadface: Username is required');
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loginPage.username).toBeVisible();
  });

  test('TC-LOGIN-005 empty password is rejected', { tag: ['@auth', '@negative'] }, async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login({ username: users.standard.username, password: '' });

    await expect(loginPage.error).toHaveText('Epic sadface: Password is required');
  });

  const nonLockedUsers = [users.standard, users.problem, users.performanceGlitch, users.error, users.visual];
  for (const user of nonLockedUsers) {
    test(`TC-LOGIN-006 ${user.username} can log in`, { tag: ['@auth', '@regression'] }, async ({ loginPage, inventoryPage }) => {
      if (user === users.performanceGlitch) test.slow(); // known-slow user: extend this test's timeout only
      await loginPage.goto();
      await loginPage.login(user);

      await expect(inventoryPage.title).toHaveText('Products');
    });
  }

  for (const path of ['/inventory.html', '/cart.html', '/checkout-step-one.html']) {
    test(`TC-LOGIN-007 logged-out visit to ${path} is blocked`, { tag: ['@auth', '@negative'] }, async ({ loginPage, page }) => {
      await page.goto(path);

      await expect(loginPage.loginButton).toBeVisible();
      await expect(loginPage.error).toContainText('You can only access');
    });
  }

  test('TC-LOGIN-008 logout ends the session', { tag: ['@auth', '@regression'] }, async ({ loginPage, inventoryPage, page }) => {
    await loginPage.goto();
    await loginPage.login(users.standard);
    await inventoryPage.logout();

    await expect(loginPage.loginButton).toBeVisible();
    await page.goto('/inventory.html');
    await expect(loginPage.error).toContainText('You can only access');
  });
});
