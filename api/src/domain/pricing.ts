import type { OrderCurrency, ProductCategory } from '@prisma/client';
import { percentOfMinor, vatFromNetMinor } from './money';

export type PricedLineInput = {
  productId: string;
  productName: string;
  productCategory: ProductCategory | null;
  quantity: number;
  unitPriceMinor: number;
};

export type CouponInput = {
  code: string;
  discountPercentage: number;
  category: ProductCategory | null;
};

export type PricedLine = PricedLineInput & {
  lineNetMinor: number;
  lineDiscountMinor: number;
  discountedNetMinor: number;
  lineVatMinor: number;
  lineGrossMinor: number;
  couponApplied: boolean;
};

export type OrderPricing = {
  lines: PricedLine[];
  itemsNetMinor: number;
  discountTotalMinor: number;
  netAfterDiscountMinor: number;
  taxTotalMinor: number;
  payableMinor: number;
  vatRateBps: number;
  couponCode: string | null;
  couponPercent: number | null;
};

export function getUnitPriceMinor(
  currency: OrderCurrency,
  gbpMinor: number | null | undefined,
  eurMinor: number | null | undefined,
): number | null {
  if (currency === 'GBP') {
    return gbpMinor ?? null;
  }
  return eurMinor ?? null;
}

export function isLineCouponEligible(
  lineCategory: ProductCategory | null,
  couponCategory: ProductCategory | null,
): boolean {
  if (couponCategory === null) {
    return true;
  }
  return lineCategory === couponCategory;
}

export function calculateOrderPricing(params: {
  lines: PricedLineInput[];
  vatRateBps: number;
  coupon?: CouponInput | null;
}): OrderPricing {
  const { lines, vatRateBps, coupon = null } = params;

  if (coupon) {
    const hasEligible = lines.some(
      (line) =>
        isLineCouponEligible(line.productCategory, coupon.category) &&
        line.unitPriceMinor * line.quantity > 0,
    );
    if (!hasEligible) {
      throw new Error('COUPON_NO_ELIGIBLE_LINES');
    }
  }

  const pricedLines: PricedLine[] = lines.map((line) => {
    const lineNetMinor = line.unitPriceMinor * line.quantity;
    const eligible =
      !!coupon && isLineCouponEligible(line.productCategory, coupon.category);
    const lineDiscountMinor = eligible
      ? percentOfMinor(lineNetMinor, coupon!.discountPercentage)
      : 0;
    const discountedNetMinor = lineNetMinor - lineDiscountMinor;
    const lineVatMinor = vatFromNetMinor(discountedNetMinor, vatRateBps);
    const lineGrossMinor = discountedNetMinor + lineVatMinor;

    return {
      ...line,
      lineNetMinor,
      lineDiscountMinor,
      discountedNetMinor,
      lineVatMinor,
      lineGrossMinor,
      couponApplied: eligible,
    };
  });

  const itemsNetMinor = pricedLines.reduce((sum, l) => sum + l.lineNetMinor, 0);
  const discountTotalMinor = pricedLines.reduce(
    (sum, l) => sum + l.lineDiscountMinor,
    0,
  );
  const netAfterDiscountMinor = pricedLines.reduce(
    (sum, l) => sum + l.discountedNetMinor,
    0,
  );
  const taxTotalMinor = pricedLines.reduce((sum, l) => sum + l.lineVatMinor, 0);
  const payableMinor = netAfterDiscountMinor + taxTotalMinor;

  return {
    lines: pricedLines,
    itemsNetMinor,
    discountTotalMinor,
    netAfterDiscountMinor,
    taxTotalMinor,
    payableMinor,
    vatRateBps,
    couponCode: coupon?.code ?? null,
    couponPercent: coupon?.discountPercentage ?? null,
  };
}
