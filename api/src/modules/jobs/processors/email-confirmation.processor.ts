import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { MailerService } from '../../notifications/mailer.service';
import { QUEUE_NAMES } from '../../../shared/queues/queue.constants';

/** Custom delays between attempts: immediate, 30s, 2m, 10m, 30m */
export const EMAIL_BACKOFF_MS = [0, 30_000, 120_000, 600_000, 1_800_000];

@Processor(QUEUE_NAMES.EMAIL_CONFIRMATION, {
  settings: {
    backoffStrategy: (attemptsMade: number) => {
      const index = Math.min(attemptsMade, EMAIL_BACKOFF_MS.length - 1);
      return EMAIL_BACKOFF_MS[index] ?? 1_800_000;
    },
  },
})
export class EmailConfirmationProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailConfirmationProcessor.name);

  constructor(private readonly mailer: MailerService) {
    super();
  }

  async process(job: Job<{ orderId: string }>) {
    this.logger.log(
      `Sending confirmation email for order ${job.data.orderId} (attempt ${job.attemptsMade + 1})`,
    );
    await this.mailer.sendOrderConfirmation({
      orderId: job.data.orderId,
      attempt: job.attemptsMade + 1,
    });
  }
}
