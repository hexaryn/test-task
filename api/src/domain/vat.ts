import type { DeliveryCountry } from '@prisma/client';

/** Standard VAT rates in basis points (2000 = 20.00%). */
export const STANDARD_VAT_BPS: Record<DeliveryCountry, number> = {
  GB: 2000,
  IE: 2300,
};

export function vatRateBpsForCountry(country: DeliveryCountry): number {
  const rate = STANDARD_VAT_BPS[country];
  if (rate === undefined) {
    throw new Error(`Unsupported delivery country: ${country}`);
  }
  return rate;
}
