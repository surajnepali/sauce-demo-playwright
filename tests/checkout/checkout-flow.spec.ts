import { test, expect } from '../../src/fixtures';
import { products, type Product } from '../../src/data/products';
import { validCustomer } from '../../src/data/customers';
import { formatUsd, sumCents, SAUCEDEMO_TAX_RATE } from '../../src/utils/price';

test.describe('Checkout - happy path', () => {
  test('TC-CHK-001 complete purchase end to end', { tag: ['@smoke', '@e2e', '@checkout'] }, async ({ inventoryPage, cartPage, checkoutPage }) => {
    const order: Product[] = [products.backpack, products.boltTShirt];
    const subtotal = sumCents(order);

    await test.step('Add products from the inventory page', async () => {
      await inventoryPage.goto();
      await inventoryPage.addToCart(...order);
      await expect(inventoryPage.cartBadge).toHaveText(String(order.length));
    });

    await test.step('Verify the cart', async () => {
      await inventoryPage.openCart();
      await expect(cartPage.items).toHaveCount(order.length);
      for (const product of order) {
        await expect(cartPage.item(product)).toBeVisible();
        await expect(cartPage.quantityOf(product)).toHaveText('1');
      }
      await cartPage.checkout();
    });

    await test.step('Enter valid customer information', async () => {
      await checkoutPage.expectOnStep('Checkout: Your Information');
      await checkoutPage.submitCustomerInfo(validCustomer);
    });

    await test.step('Verify the order overview and totals', async () => {
      await checkoutPage.expectOnStep('Checkout: Overview');
      for (const product of order) {
        const checkoutItem = checkoutPage.item(product);

        await expect(checkoutItem).toBeVisible();
        await expect(checkoutItem.getByTestId('inventory-item-name'))
          .toHaveText(product.name);

        await expect(checkoutItem.getByTestId('inventory-item-price'))
          .toHaveText(formatUsd(product.priceCents));

        await expect(checkoutItem.getByTestId('item-quantity'))
          .toHaveText('1');
      }

      await expect(checkoutPage.subtotalLabel)
        .toHaveText(`Item total: ${formatUsd(subtotal)}`);

      const summary = await checkoutPage.summaryCents();
      expect(summary.subtotal, 'subtotal equals the sum of item prices').toBe(subtotal);
      expect(Math.abs(summary.tax - Math.round(subtotal * SAUCEDEMO_TAX_RATE)), 'tax is 8% (within 1 cent rounding)').toBeLessThanOrEqual(1);
      expect(summary.total, 'total = subtotal + tax').toBe(summary.subtotal + summary.tax);
    });

    await test.step('Finish and verify the order confirmation', async () => {
      await checkoutPage.finish();
      await checkoutPage.expectOnStep('Checkout: Complete!');
      await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
      await expect(checkoutPage.completeText).toContainText('Your order has been dispatched');
    });

    await test.step('Return home: cart is empty after the order', async () => {
      await checkoutPage.backHomeButton.click();
      await expect(inventoryPage.title).toHaveText('Products');
      await expect(inventoryPage.cartBadge).toHaveCount(0);
    });
  });

  test('TC-CHK-002 order total is correct for a single item', { tag: ['@checkout', '@regression'] }, async ({ inventoryPage, cartPage, checkoutPage }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart(products.fleeceJacket);
    await inventoryPage.openCart();
    await cartPage.checkout();
    await checkoutPage.submitCustomerInfo(validCustomer);

    const summary = await checkoutPage.summaryCents();
    expect(summary.subtotal).toBe(products.fleeceJacket.priceCents);
    expect(summary.total).toBe(summary.subtotal + summary.tax);
  });
});
