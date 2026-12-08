import type { OrderStatus, PaymentStatus } from '@prisma/client';

export type OrderAction =
  | 'simulate_payment_success'
  | 'simulate_payment_failure'
  | 'request_refund';

export function availableActions(params: {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  expiresAt: Date;
  now?: Date;
}): OrderAction[] {
  const now = params.now ?? new Date();
  const expiredByTime = now.getTime() >= params.expiresAt.getTime();

  if (
    params.status === 'awaiting_payment' &&
    params.paymentStatus === 'pending' &&
    !expiredByTime
  ) {
    return ['simulate_payment_success', 'simulate_payment_failure'];
  }

  if (params.status === 'paid' && params.paymentStatus === 'paid') {
    return ['request_refund'];
  }

  return [];
}
