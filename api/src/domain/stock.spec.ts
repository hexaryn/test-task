import { assertPurchasableQuantity } from './stock';

describe('stock validation', () => {
  it('allows purchase within stock', () => {
    expect(() =>
      assertPurchasableQuantity({
        inStock: 5,
        allowSellingWhenOutOfStock: false,
        quantity: 3,
      }),
    ).not.toThrow();
  });

  it('rejects insufficient stock when oversell is disabled', () => {
    expect(() =>
      assertPurchasableQuantity({
        inStock: 1,
        allowSellingWhenOutOfStock: false,
        quantity: 2,
      }),
    ).toThrow('INSUFFICIENT_STOCK');
  });

  it('allows oversell when configured', () => {
    expect(() =>
      assertPurchasableQuantity({
        inStock: 0,
        allowSellingWhenOutOfStock: true,
        quantity: 2,
      }),
    ).not.toThrow();
  });

  it('rejects invalid quantities', () => {
    expect(() =>
      assertPurchasableQuantity({
        inStock: 10,
        allowSellingWhenOutOfStock: true,
        quantity: 0,
      }),
    ).toThrow('INVALID_QUANTITY');
  });
});
