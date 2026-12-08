import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { PaymentsService } from '../../payments/payments.service';
import { QUEUE_NAMES } from '../../../shared/queues/queue.constants';

@Processor(QUEUE_NAMES.EXPIRATION_SWEEP)
export class ExpirationSweepProcessor extends WorkerHost {
  private readonly logger = new Logger(ExpirationSweepProcessor.name);

  constructor(private readonly paymentsService: PaymentsService) {
    super();
  }

  async process() {
    const count = await this.paymentsService.sweepExpired();
    if (count > 0) {
      this.logger.log(`Expiration sweep expired ${count} order(s)`);
    }
  }

  @OnWorkerEvent('failed')
  onFailed() {
    this.logger.warn('Expiration sweep job failed');
  }
}
