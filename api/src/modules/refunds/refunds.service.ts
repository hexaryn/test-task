import { Injectable, Logger } from '@nestjs/common';
import {
  ConflictError,
  DomainError,
  NotFoundError,
} from '../../shared/errors/domain.error';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { OUTBOX_TYPES } from '../../shared/queues/queue.constants';
import { mapOrder } from '../orders/orders.mapper';

@Injectable()
export class RefundsService {
  private readonly logger = new Logger(RefundsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async requestFullRefund(orderId: string) {
    const order = await this.prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true, paymentAttempts: true, refunds: true },
      });
      if (!current) {
        throw new NotFoundError(`Order ${orderId} not found`, 'ORDER_NOT_FOUND');
      }

      if (current.status === 'refunded' || current.paymentStatus === 'refunded') {
        throw new ConflictError(
          'Order is already refunded',
          'REFUND_ALREADY_COMPLETED',
        );
      }

      if (current.status !== 'paid' || current.paymentStatus !== 'paid') {
        throw new DomainError(
          'ORDER_NOT_REFUNDABLE',
          'Only successfully paid orders can be refunded',
          409,
        );
      }

      const now = new Date();
      const updated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: 'paid',
          paymentStatus: 'paid',
        },
        data: {
          status: 'refunded',
          paymentStatus: 'refunded',
          refundedAt: now,
        },
      });

      if (updated.count !== 1) {
        throw new ConflictError(
          'Unable to refund order in its current state',
          'REFUND_CONFLICT',
        );
      }

      await tx.refund.create({
        data: {
          orderId,
          amountMinor: current.payableMinor,
          status: 'completed',
        },
      });

      await tx.outboxMessage.create({
        data: {
          type: OUTBOX_TYPES.ORDER_REFUND_REQUESTED,
          dedupeKey: `order.refund:${orderId}`,
          payload: {
            orderId,
            amountMinor: current.payableMinor,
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

    this.logger.log(`Full refund completed for order ${orderId}`);
    return mapOrder(order);
  }
}
