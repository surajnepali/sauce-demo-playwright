import { test, expect } from '../../src/fixtures';
import { allProducts, TOTAL_PRODUCTS } from '../../src/data/products';
import { formatUsd } from '../../src/utils/price';
import type { SortOption } from '../../src/pages/inventory.page';

test.describe('Inventory page', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
  });

  test('TC-INV-001 shows the full catalogue and an empty cart', { tag: ['@smoke', '@inventory'] }, async ({ inventoryPage }) => {
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.items).toHaveCount(TOTAL_PRODUCTS);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  for (const product of allProducts) {
    test(`TC-INV-002 "${product.name}" shows the expected name, price and add button`, { tag: ['@inventory', '@regression'] }, async ({ inventoryPage }) => {
      const card = inventoryPage.item(product);

      await expect(card).toBeVisible();
      await expect(card.getByTestId('inventory-item-price')).toHaveText(formatUsd(product.priceCents));
      await expect(card.getByRole('img')).toBeVisible();
      await expect(inventoryPage.addToCartButton(product)).toHaveText('Add to cart');
    });
  }

  const sortCases: { option: SortOption; label: string }[] = [
    { option: 'az', label: 'name A to Z' },
    { option: 'za', label: 'name Z to A' },
    { option: 'lohi', label: 'price low to high' },
    { option: 'hilo', label: 'price high to low' },
  ];

  for (const { option, label } of sortCases) {
    test(`TC-INV-003 sorting by ${label}`, { tag: ['@inventory', '@regression'] }, async ({ inventoryPage }) => {
      await inventoryPage.sortBy(option);
      await expect(inventoryPage.sortDropdown).toHaveValue(option);

      if (option === 'az' || option === 'za') {
        const expected = allProducts.map((p) => p.name).sort();
        if (option === 'za') expected.reverse();
        await expect(inventoryPage.names).toHaveText(expected);
      } else {
        const expected = allProducts.map((p) => p.priceCents).sort((a, b) => a - b);
        if (option === 'hilo') expected.reverse();
        await expect.poll(() => inventoryPage.displayedPricesCents()).toEqual(expected);
      }
    });
  }
});
