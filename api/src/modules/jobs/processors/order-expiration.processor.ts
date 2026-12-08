import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PaymentsService } from '../../payments/payments.service';
import { QUEUE_NAMES } from '../../../shared/queues/queue.constants';

@Processor(QUEUE_NAMES.ORDER_EXPIRATION)
export class OrderExpirationProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderExpirationProcessor.name);

  constructor(private readonly paymentsService: PaymentsService) {
    super();
  }

  async process(job: Job<{ orderId: string }>) {
    const expired = await this.paymentsService.expireIfDue(job.data.orderId);
    this.logger.log(
      `Expiration job for ${job.data.orderId}: ${expired ? 'expired' : 'noop'}`,
    );
  }
}
