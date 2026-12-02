import { test, expect } from '../../src/fixtures';
import { products, type Product } from '../../src/data/products';
import { formatUsd } from '../../src/utils/price';

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('TC-CART-001 a single product shows correct name, quantity and price', { tag: ['@smoke', '@cart'] }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(products.backpack);
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.openCart();
    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.item(products.backpack)).toBeVisible();
    await expect(cartPage.quantityOf(products.backpack)).toHaveText('1');
    await expect(cartPage.priceOf(products.backpack)).toHaveText(formatUsd(products.backpack.priceCents));
  });

  test('TC-CART-002 multiple products: badge count, contents, quantities and prices are correct', { tag: ['@smoke', '@cart'] }, async ({ inventoryPage, cartPage }) => {
    const chosen: Product[] = [products.backpack, products.bikeLight, products.onesie];
    await inventoryPage.addToCart(...chosen);
    await expect(inventoryPage.cartBadge).toHaveText(String(chosen.length));

    await inventoryPage.openCart();
    await expect(cartPage.items).toHaveCount(chosen.length);
    for (const product of chosen) {
      await expect(cartPage.item(product), `${product.name} should be in the cart`).toBeVisible();
      await expect(cartPage.quantityOf(product)).toHaveText('1');
      await expect(cartPage.priceOf(product)).toHaveText(formatUsd(product.priceCents));
    }
    // Products we did not add must not be there.
    await expect(cartPage.item(products.fleeceJacket)).toHaveCount(0);
  });

  test('TC-CART-003 removing from the inventory page updates the badge', { tag: ['@cart', '@regression'] }, async ({ inventoryPage }) => {
    await inventoryPage.addToCart(products.backpack, products.bikeLight);
    await expect(inventoryPage.cartBadge).toHaveText('2');

    await inventoryPage.removeFromCart(products.backpack);
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.removeFromCart(products.bikeLight);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  test('TC-CART-004 removing from the cart page removes the item and updates the badge', { tag: ['@cart', '@regression'] }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(products.backpack, products.boltTShirt);
    await inventoryPage.openCart();

    await cartPage.remove(products.backpack);

    await expect(cartPage.item(products.backpack)).toHaveCount(0);
    await expect(cartPage.items).toHaveCount(1);
    await expect(inventoryPage.cartBadge).toHaveText('1');
  });

  test('TC-CART-005 cart contents persist when continuing shopping', { tag: ['@cart', '@regression'] }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(products.redTShirt);
    await inventoryPage.openCart();
    await cartPage.continueShoppingButton.click();

    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await expect(inventoryPage.removeButton(products.redTShirt)).toBeVisible();
  });


  test('TC-CART-006 adding the same product again does not create a duplicate line', { tag: ['@cart', '@negative', '@regression'] }, async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart(products.backpack);

    await expect(inventoryPage.addToCartButton(products.backpack)).toHaveCount(0);
    await expect(inventoryPage.removeButton(products.backpack)).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.openCart();
    await expect(cartPage.items).toHaveCount(1);
    await expect(cartPage.item(products.backpack)).toHaveCount(1);
    await expect(cartPage.quantityOf(products.backpack)).toHaveText('1');
  });

  test('TC-CART-007 empty cart displays no products and keeps navigation available', { tag: ['@cart', '@regression'] }, async ({ cartPage }) => {
    await cartPage.goto();

    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.items).toHaveCount(0);
    await expect(cartPage.checkoutButton).toBeVisible();
    await expect(cartPage.continueShoppingButton).toBeVisible();
  });

});
