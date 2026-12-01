/** Single source of truth for the product catalogue. Prices are in cents to avoid float errors. */
export interface Product {
  /** Used by SauceDemo to build data-test ids, e.g. add-to-cart-<id> */
  id: string;
  name: string;
  priceCents: number;
}

export const products = {
  backpack: { id: 'sauce-labs-backpack', name: 'Sauce Labs Backpack', priceCents: 2999 },
  bikeLight: { id: 'sauce-labs-bike-light', name: 'Sauce Labs Bike Light', priceCents: 999 },
  boltTShirt: { id: 'sauce-labs-bolt-t-shirt', name: 'Sauce Labs Bolt T-Shirt', priceCents: 1599 },
  fleeceJacket: { id: 'sauce-labs-fleece-jacket', name: 'Sauce Labs Fleece Jacket', priceCents: 4999 },
  onesie: { id: 'sauce-labs-onesie', name: 'Sauce Labs Onesie', priceCents: 799 },
  redTShirt: { id: 'test.allthethings()-t-shirt-(red)', name: 'Test.allTheThings() T-Shirt (Red)', priceCents: 1599 },
} satisfies Record<string, Product>;

export const allProducts: Product[] = Object.values(products);
export const TOTAL_PRODUCTS = allProducts.length;
