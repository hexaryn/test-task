import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../../shared/queues/queue.constants';

@Injectable()
export class JobsScheduler implements OnModuleInit {
  private readonly logger = new Logger(JobsScheduler.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.OUTBOX_RELAY)
    private readonly outboxRelayQueue: Queue,
    @InjectQueue(QUEUE_NAMES.EXPIRATION_SWEEP)
    private readonly expirationSweepQueue: Queue,
  ) {}

  async onModuleInit() {
    await this.outboxRelayQueue.upsertJobScheduler(
      'outbox-relay-repeat',
      { every: 2_000 },
      {
        name: 'relay',
        data: {},
        opts: {
          removeOnComplete: 50,
          removeOnFail: 50,
        },
      },
    );

    await this.expirationSweepQueue.upsertJobScheduler(
      'expiration-sweep-repeat',
      { every: 60_000 },
      {
        name: 'sweep',
        data: {},
        opts: {
          removeOnComplete: 50,
          removeOnFail: 50,
        },
      },
    );

    this.logger.log('Scheduled outbox relay and expiration sweep jobs');
  }
}
