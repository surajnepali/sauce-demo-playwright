/** "$29.99" or "Item total: $29.99" -> 2999 (cents). */
export function parseCents(text: string): number {
  const match = text.match(/\$(\d+(?:\.\d{1,2})?)/);
  if (!match?.[1]) throw new Error(`No price found in "${text}"`);
  return Math.round(parseFloat(match[1]) * 100);
}

/** 2999 -> "$29.99" */
export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export const sumCents = (items: { priceCents: number }[]): number =>
  items.reduce((total, item) => total + item.priceCents, 0);

export const SAUCEDEMO_TAX_RATE = 0.08;
