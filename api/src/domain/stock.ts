export type StockCheckInput = {
  inStock: number;
  allowSellingWhenOutOfStock: boolean;
  quantity: number;
};

export function assertPurchasableQuantity(input: StockCheckInput): void {
  const { inStock, allowSellingWhenOutOfStock, quantity } = input;
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('INVALID_QUANTITY');
  }
  if (inStock >= quantity) {
    return;
  }
  if (allowSellingWhenOutOfStock) {
    return;
  }
  throw new Error('INSUFFICIENT_STOCK');
}

/**
 * When oversell is allowed, stock may become negative (backorder semantics).
 * When oversell is not allowed, require inStock >= quantity via conditional SQL.
 */
export function canOversell(allowSellingWhenOutOfStock: boolean): boolean {
  return allowSellingWhenOutOfStock;
}
