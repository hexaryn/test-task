import type {
  Order,
  OrderItem,
  PaymentAttempt,
  Refund,
} from '@prisma/client';
import { availableActions } from '../../domain/order-actions';

type OrderWithRelations = Order & {
  items: OrderItem[];
  paymentAttempts?: PaymentAttempt[];
  refunds?: Refund[];
};

export function mapOrder(order: OrderWithRelations) {
  return {
    id: order.id,
    customerId: order.customerId,
    customerEmail: order.customerEmail,
    customerName: order.customerName,
    deliveryCountry: order.deliveryCountry,
    currency: order.currency,
    status: order.status,
    paymentStatus: order.paymentStatus,
    vatRateBps: order.vatRateBps,
    itemsNetMinor: order.itemsNetMinor,
    discountTotalMinor: order.discountTotalMinor,
    netAfterDiscountMinor: order.netAfterDiscountMinor,
    taxTotalMinor: order.taxTotalMinor,
    payableMinor: order.payableMinor,
    couponCode: order.couponCode,
    couponPercent: order.couponPercent,
    expiresAt: order.expiresAt.toISOString(),
    paidAt: order.paidAt?.toISOString() ?? null,
    cancelledAt: order.cancelledAt?.toISOString() ?? null,
    refundedAt: order.refundedAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      productCategory: item.productCategory,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      lineNetMinor: item.lineNetMinor,
      lineDiscountMinor: item.lineDiscountMinor,
      discountedNetMinor: item.discountedNetMinor,
      lineVatMinor: item.lineVatMinor,
      lineGrossMinor: item.lineGrossMinor,
    })),
    paymentAttempts: (order.paymentAttempts ?? []).map((a) => ({
      id: a.id,
      outcome: a.outcome,
      createdAt: a.createdAt.toISOString(),
    })),
    refunds: (order.refunds ?? []).map((r) => ({
      id: r.id,
      amountMinor: r.amountMinor,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
    availableActions: availableActions({
      status: order.status,
      paymentStatus: order.paymentStatus,
      expiresAt: order.expiresAt,
    }),
  };
}
