import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { OutboxService } from '../../outbox/outbox.service';
import { QUEUE_NAMES } from '../../../shared/queues/queue.constants';

@Processor(QUEUE_NAMES.OUTBOX_RELAY)
export class OutboxRelayProcessor extends WorkerHost {
  private readonly logger = new Logger(OutboxRelayProcessor.name);

  constructor(private readonly outboxService: OutboxService) {
    super();
  }

  async process() {
    const published = await this.outboxService.publishPending();
    if (published > 0) {
      this.logger.debug(`Outbox relay published ${published} message(s)`);
    }
  }
}
