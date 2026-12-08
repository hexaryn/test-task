import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../shared/queues/queue.constants';

@Processor(QUEUE_NAMES.REFUND_PROCESSING)
export class RefundProcessor extends WorkerHost {
  private readonly logger = new Logger(RefundProcessor.name);

  async process(job: Job<{ orderId: string; amountMinor: number }>) {
    // Refund is already committed in DB; this job simulates async PSP settlement.
    this.logger.log(
      `Simulated refund settlement for order ${job.data.orderId} amount=${job.data.amountMinor}`,
    );
  }
}
