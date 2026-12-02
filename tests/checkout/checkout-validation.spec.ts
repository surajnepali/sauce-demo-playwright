import { test, expect } from '../../src/fixtures';
import { products } from '../../src/data/products';
import { invalidCheckoutCases } from '../../src/data/customers';

test.describe('Checkout - negative scenarios', () => {
  test.beforeEach(async ({ inventoryPage, cartPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(products.onesie);
    await inventoryPage.openCart();
    await cartPage.checkout();
  });

  for (const { title, customer, error } of invalidCheckoutCases) {
    test(`TC-CHK-N01 ${title} is rejected`, { tag: ['@checkout', '@negative', '@regression'] }, async ({ checkoutPage }) => {
      await checkoutPage.submitCustomerInfo(customer);

      await expect(checkoutPage.error).toHaveText(error);
      await checkoutPage.expectOnStep('Checkout: Your Information'); // user is not advanced

      await expect(checkoutPage.firstName).toHaveValue(customer.firstName);
      await expect(checkoutPage.lastName).toHaveValue(customer.lastName);
      await expect(checkoutPage.postalCode).toHaveValue(customer.postalCode);

      await expect(checkoutPage.cartBadge).toHaveText('1');
    });
  }

  test('TC-CHK-N02 cancelling returns to the cart with items intact', { tag: ['@checkout', '@negative', '@regression'] }, async ({ checkoutPage, cartPage }) => {
    await checkoutPage.cancelButton.click();

    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.item(products.onesie)).toBeVisible();
  });
});
