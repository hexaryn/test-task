export const QUEUE_NAMES = {
  OUTBOX_RELAY: 'outbox-relay',
  ORDER_EXPIRATION: 'order-expiration',
  EMAIL_CONFIRMATION: 'email-confirmation',
  REFUND_PROCESSING: 'refund-processing',
  EXPIRATION_SWEEP: 'expiration-sweep',
} as const;

export const OUTBOX_TYPES = {
  ORDER_CREATED: 'order.created',
  ORDER_PAID: 'order.paid',
  ORDER_REFUND_REQUESTED: 'order.refund_requested',
} as const;
