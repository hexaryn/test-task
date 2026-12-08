import { calculateOrderPricing, isLineCouponEligible } from './pricing';

describe('pricing', () => {
  const lines = [
    {
      productId: 'p1',
      productName: 'Chair',
      productCategory: 'furniture' as const,
      quantity: 2,
      unitPriceMinor: 10000,
    },
    {
      productId: 'p2',
      productName: 'Headphones',
      productCategory: 'electronics' as const,
      quantity: 1,
      unitPriceMinor: 5000,
    },
  ];

  it('applies unrestricted coupon to all lines and VAT on discounted net', () => {
    const pricing = calculateOrderPricing({
      lines,
      vatRateBps: 2000,
      coupon: { code: 'SAVE10', discountPercentage: 10, category: null },
    });

    expect(pricing.discountTotalMinor).toBe(2500);
    expect(pricing.netAfterDiscountMinor).toBe(22500);
    expect(pricing.taxTotalMinor).toBe(4500);
    expect(pricing.payableMinor).toBe(27000);
  });

  it('applies category coupon only to matching lines', () => {
    const pricing = calculateOrderPricing({
      lines,
      vatRateBps: 2000,
      coupon: {
        code: 'FURN15',
        discountPercentage: 15,
        category: 'furniture',
      },
    });

    expect(pricing.lines[0].lineDiscountMinor).toBe(3000);
    expect(pricing.lines[1].lineDiscountMinor).toBe(0);
    expect(pricing.discountTotalMinor).toBe(3000);
  });

  it('rejects coupon with no eligible lines', () => {
    expect(() =>
      calculateOrderPricing({
        lines: [
          {
            productId: 'p3',
            productName: 'Misc',
            productCategory: null,
            quantity: 1,
            unitPriceMinor: 1000,
          },
        ],
        vatRateBps: 2300,
        coupon: {
          code: 'TECHONLY5',
          discountPercentage: 5,
          category: 'electronics',
        },
      }),
    ).toThrow('COUPON_NO_ELIGIBLE_LINES');
  });

  it('checks coupon line eligibility', () => {
    expect(isLineCouponEligible('furniture', null)).toBe(true);
    expect(isLineCouponEligible('furniture', 'furniture')).toBe(true);
    expect(isLineCouponEligible('electronics', 'furniture')).toBe(false);
  });
});
