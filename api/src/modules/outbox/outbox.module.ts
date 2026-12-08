import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { QUEUE_NAMES } from '../../shared/queues/queue.constants';
import { OutboxService } from './outbox.service';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.ORDER_EXPIRATION },
      { name: QUEUE_NAMES.EMAIL_CONFIRMATION },
      { name: QUEUE_NAMES.REFUND_PROCESSING },
    ),
  ],
  providers: [OutboxService],
  exports: [OutboxService, BullModule],
})
export class OutboxModule {}
