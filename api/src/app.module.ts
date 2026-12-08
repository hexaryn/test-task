import { Module } from '@nestjs/common';
import { AppConfigModule } from './shared/config/app-config.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { CustomersModule } from './modules/customers/customers.module';
import { ProductsModule } from './modules/products/products.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RefundsModule } from './modules/refunds/refunds.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OutboxModule } from './modules/outbox/outbox.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    CustomersModule,
    ProductsModule,
    OrdersModule,
    PaymentsModule,
    RefundsModule,
    NotificationsModule,
    OutboxModule,
    JobsModule,
    HealthModule,
  ],
})
export class AppModule {}
