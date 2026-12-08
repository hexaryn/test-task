import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnv } from '../../shared/config/env.validation';
import { QUEUE_NAMES } from '../../shared/queues/queue.constants';
import { NotificationsModule } from '../notifications/notifications.module';
import { OutboxModule } from '../outbox/outbox.module';
import { PaymentsModule } from '../payments/payments.module';
import { JobsScheduler } from './jobs.scheduler';
import { EmailConfirmationProcessor } from './processors/email-confirmation.processor';
import { ExpirationSweepProcessor } from './processors/expiration-sweep.processor';
import { OrderExpirationProcessor } from './processors/order-expiration.processor';
import { OutboxRelayProcessor } from './processors/outbox-relay.processor';
import { RefundProcessor } from './processors/refund.processor';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppEnv, true>) => ({
        connection: {
          host: config.get('REDIS_HOST', { infer: true }),
          port: config.get('REDIS_PORT', { infer: true }),
        },
      }),
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.OUTBOX_RELAY },
      { name: QUEUE_NAMES.ORDER_EXPIRATION },
      { name: QUEUE_NAMES.EMAIL_CONFIRMATION },
      { name: QUEUE_NAMES.REFUND_PROCESSING },
      { name: QUEUE_NAMES.EXPIRATION_SWEEP },
    ),
    OutboxModule,
    PaymentsModule,
    NotificationsModule,
  ],
  providers: [
    JobsScheduler,
    OutboxRelayProcessor,
    OrderExpirationProcessor,
    EmailConfirmationProcessor,
    ExpirationSweepProcessor,
    RefundProcessor,
  ],
})
export class JobsModule {}
