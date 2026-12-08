import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  OUTBOX_TYPES,
  QUEUE_NAMES,
} from '../../shared/queues/queue.constants';

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(QUEUE_NAMES.ORDER_EXPIRATION)
    private readonly expirationQueue: Queue,
    @InjectQueue(QUEUE_NAMES.EMAIL_CONFIRMATION)
    private readonly emailQueue: Queue,
    @InjectQueue(QUEUE_NAMES.REFUND_PROCESSING)
    private readonly refundQueue: Queue,
  ) {}

  async publishPending(limit = 50): Promise<number> {
    const pending = await this.prisma.outboxMessage.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    let published = 0;
    for (const message of pending) {
      try {
        await this.publishOne(message.id, message.type, message.payload);
        await this.prisma.outboxMessage.update({
          where: { id: message.id },
          data: {
            status: 'published',
            processedAt: new Date(),
            attempts: { increment: 1 },
            lastError: null,
          },
        });
        published += 1;
      } catch (error) {
        const errMessage =
          error instanceof Error ? error.message : String(error);
        this.logger.error(
          `Failed to publish outbox ${message.id}: ${errMessage}`,
        );
        await this.prisma.outboxMessage.update({
          where: { id: message.id },
          data: {
            attempts: { increment: 1 },
            lastError: errMessage,
            status: 'pending',
          },
        });
      }
    }
    return published;
  }

  private async publishOne(id: string, type: string, payload: unknown) {
    const data = payload as Record<string, unknown>;

    switch (type) {
      case OUTBOX_TYPES.ORDER_CREATED: {
        const orderId = String(data.orderId);
        const expiresAt = new Date(String(data.expiresAt));
        const delay = Math.max(0, expiresAt.getTime() - Date.now());
        await this.expirationQueue.add(
          'expire-order',
          { orderId },
          {
            // BullMQ custom job IDs cannot contain ':'
            jobId: `expire-${orderId}`,
            delay,
            removeOnComplete: 100,
            removeOnFail: 100,
            attempts: 5,
            backoff: { type: 'exponential', delay: 5_000 },
          },
        );
        break;
      }
      case OUTBOX_TYPES.ORDER_PAID: {
        const orderId = String(data.orderId);
        await this.emailQueue.add(
          'send-confirmation',
          { orderId },
          {
            jobId: `order-confirmation-${orderId}`,
            removeOnComplete: 100,
            removeOnFail: false,
            attempts: 5,
            backoff: {
              type: 'custom',
            },
          },
        );
        break;
      }
      case OUTBOX_TYPES.ORDER_REFUND_REQUESTED: {
        const orderId = String(data.orderId);
        await this.refundQueue.add(
          'simulate-refund',
          { orderId, amountMinor: data.amountMinor },
          {
            jobId: `refund-${orderId}`,
            removeOnComplete: 100,
            removeOnFail: 100,
            attempts: 3,
            backoff: { type: 'exponential', delay: 2_000 },
          },
        );
        break;
      }
      default:
        this.logger.warn(`Unknown outbox type ${type} for message ${id}`);
    }
  }
}
