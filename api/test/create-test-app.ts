import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { CustomersModule } from '../src/modules/customers/customers.module';
import { NotificationsModule } from '../src/modules/notifications/notifications.module';
import { OrdersModule } from '../src/modules/orders/orders.module';
import { PaymentsModule } from '../src/modules/payments/payments.module';
import { ProductsModule } from '../src/modules/products/products.module';
import { RefundsModule } from '../src/modules/refunds/refunds.module';
import { AppConfigModule } from '../src/shared/config/app-config.module';
import { GlobalExceptionFilter } from '../src/shared/errors/http-exception.filter';
import { PrismaModule } from '../src/shared/prisma/prisma.module';

/**
 * HTTP/API test application without BullMQ workers / Terminus.
 * Business writes still persist outbox rows; queue publishing is covered in runtime smoke tests.
 */
export async function createTestApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [
      AppConfigModule,
      PrismaModule,
      CustomersModule,
      ProductsModule,
      OrdersModule,
      PaymentsModule,
      RefundsModule,
      NotificationsModule,
    ],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.useGlobalFilters(new GlobalExceptionFilter());
  await app.init();
  return app;
}
