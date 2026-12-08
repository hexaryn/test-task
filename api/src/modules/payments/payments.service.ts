import { Injectable, Logger } from '@nestjs/common';
import {
  ConflictError,
  DomainError,
  NotFoundError,
} from '../../shared/errors/domain.error';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { OUTBOX_TYPES } from '../../shared/queues/queue.constants';
import { mapOrder } from '../orders/orders.mapper';
import { SimulatePaymentDto } from './dto/simulate-payment.dto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async simulate(orderId: string, dto: SimulatePaymentDto) {
    if (dto.outcome === 'failure') {
      return this.simulateFailure(orderId);
    }
    return this.simulateSuccess(orderId);
  }

  private async simulateFailure(orderId: string) {
    const order = await this.prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true, paymentAttempts: true, refunds: true },
      });
      if (!current) {
        throw new NotFoundError(`Order ${orderId} not found`, 'ORDER_NOT_FOUND');
      }

      const now = new Date();
      if (
        current.paymentStatus !== 'pending' ||
        current.status !== 'awaiting_payment' ||
        now.getTime() >= current.expiresAt.getTime()
      ) {
        throw new DomainError(
          'ORDER_NOT_PAYABLE',
          'Order is not payable in its current state',
          409,
        );
      }

      await tx.paymentAttempt.create({
        data: { orderId, outcome: 'failure' },
      });

      return tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: {
          items: true,
          paymentAttempts: { orderBy: { createdAt: 'asc' } },
          refunds: true,
        },
      });
    });

    this.logger.log(`Payment failure simulated for order ${orderId}`);
    return mapOrder(order);
  }

  private async simulateSuccess(orderId: string) {
    const order = await this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const current = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true, paymentAttempts: true, refunds: true },
      });
      if (!current) {
        throw new NotFoundError(
          `Order ${orderId} not found`,
          'ORDER_NOT_FOUND',
        );
      }
      if (current.paymentStatus === 'paid' && current.status === 'paid') {
        throw new ConflictError(
          'Order is already paid',
          'PAYMENT_ALREADY_COMPLETED',
        );
      }
      if (
        current.paymentStatus !== 'pending' ||
        current.status !== 'awaiting_payment' ||
        now.getTime() >= current.expiresAt.getTime()
      ) {
        throw new DomainError(
          'ORDER_NOT_PAYABLE',
          'Order is not payable in its current state',
          409,
        );
      }

      // Claim coupon before marking paid so a race cannot leave a stuck paid order.
      if (current.couponId) {
        const claimed = await tx.customerCoupon.updateMany({
          where: {
            id: current.couponId,
            consumedAt: null,
            expired: false,
          },
          data: { consumedAt: now },
        });
        if (claimed.count !== 1) {
          throw new ConflictError(
            'Coupon was already consumed by another order',
            'COUPON_ALREADY_CONSUMED',
          );
        }
      }

      // Conditional update enforces idempotency and pay-vs-expire races
      const updated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          expiresAt: { gt: now },
        },
        data: {
          status: 'paid',
          paymentStatus: 'paid',
          paidAt: now,
        },
      });

      if (updated.count !== 1) {
        throw new DomainError(
          'ORDER_NOT_PAYABLE',
          'Order is not payable in its current state',
          409,
        );
      }

      await tx.paymentAttempt.create({
        data: { orderId, outcome: 'success' },
      });

      await tx.customer.update({
        where: { id: current.customerId },
        data: { completedOrdersCount: { increment: 1 } },
      });

      await tx.outboxMessage.create({
        data: {
          type: OUTBOX_TYPES.ORDER_PAID,
          dedupeKey: `order.paid:${orderId}`,
          payload: {
            orderId,
            customerEmail: current.customerEmail,
          },
        },
      });

      return tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: {
          items: true,
          paymentAttempts: { orderBy: { createdAt: 'asc' } },
          refunds: true,
        },
      });
    });

    this.logger.log(
      `Payment success for order ${orderId}; confirmation email queued via outbox`,
    );
    return mapOrder(order);
  }

  /**
   * Expire a single unpaid order if still pending and past expiresAt.
   * Returns true when this call performed the expiration.
   */
  async expireIfDue(orderId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const updated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          expiresAt: { lte: now },
        },
        data: {
          status: 'cancelled',
          paymentStatus: 'expired',
          cancelledAt: now,
        },
      });

      if (updated.count !== 1) {
        return false;
      }

      const order = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { items: true },
      });

      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { inStock: { increment: item.quantity } },
        });
      }

      await tx.customer.update({
        where: { id: order.customerId },
        data: { abandonedOrdersCount: { increment: 1 } },
      });

      this.logger.log(`Order ${orderId} payment expired`);
      return true;
    });
  }

  async sweepExpired(): Promise<number> {
    const now = new Date();
    const due = await this.prisma.order.findMany({
      where: {
        status: 'awaiting_payment',
        paymentStatus: 'pending',
        expiresAt: { lte: now },
      },
      select: { id: true },
      take: 100,
    });

    let count = 0;
    for (const row of due) {
      const expired = await this.expireIfDue(row.id);
      if (expired) count += 1;
    }
    return count;
  }
}
