import { INestApplication } from '@nestjs/common';
import { execSync } from 'node:child_process';
import request from 'supertest';
import { App } from 'supertest/types';
import { MailerService } from '../src/modules/notifications/mailer.service';
import { PaymentsService } from '../src/modules/payments/payments.service';
import { PrismaService } from '../src/shared/prisma/prisma.service';
import { createTestApp } from './create-test-app';

describe('Orders API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let payments: PaymentsService;
  let mailer: MailerService;

  beforeAll(async () => {
    execSync('npx tsx prisma/seed.ts', {
      cwd: process.cwd(),
      stdio: 'inherit',
    });

    app = await createTestApp();
    prisma = app.get(PrismaService);
    payments = app.get(PaymentsService);
    mailer = app.get(MailerService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function firstProductId() {
    const product = await prisma.product.findFirst({
      where: { inStock: { gt: 0 }, gbpMinor: { not: null } },
      orderBy: { name: 'asc' },
    });
    if (!product) throw new Error('No product available for tests');
    return product.id;
  }

  it('rejects unknown customer email', async () => {
    const productId = await firstProductId();
    await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        email: 'missing@example.com',
        items: [{ productId, quantity: 1 }],
      })
      .expect(404)
      .expect(({ body }) => {
        expect(body.code).toBe('CUSTOMER_NOT_FOUND');
      });
  });

  it('creates an order, fails payment, then succeeds with outbox email event', async () => {
    const productId = await firstProductId();

    const createRes = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        email: 's.whitfield@meridian-demo.com',
        items: [{ productId, quantity: 1 }],
        couponCode: 'SPRING8',
      })
      .expect(201);

    const orderId = createRes.body.id as string;
    expect(createRes.body.status).toBe('awaiting_payment');
    expect(createRes.body.paymentStatus).toBe('pending');
    expect(createRes.body.discountTotalMinor).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/payments/simulate`)
      .send({ outcome: 'failure' })
      .expect(201)
      .expect(({ body }) => {
        expect(body.paymentStatus).toBe('pending');
        expect(
          body.paymentAttempts.some(
            (a: { outcome: string }) => a.outcome === 'failure',
          ),
        ).toBe(true);
      });

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/payments/simulate`)
      .send({ outcome: 'success' })
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('paid');
        expect(body.paymentStatus).toBe('paid');
      });

    const outbox = await prisma.outboxMessage.findUnique({
      where: { dedupeKey: `order.paid:${orderId}` },
    });
    expect(outbox).toBeTruthy();

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/payments/simulate`)
      .send({ outcome: 'success' })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/refunds`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('refunded');
        expect(body.paymentStatus).toBe('refunded');
      });
  });

  it('expires unpaid orders and restores stock', async () => {
    const product = await prisma.product.findFirstOrThrow({
      where: { allowSellingWhenOutOfStock: false, inStock: { gte: 1 } },
    });
    const stockBefore = product.inStock;

    const createRes = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        email: 'eoin.gallagher@meridian.ie',
        items: [{ productId: product.id, quantity: 1 }],
      })
      .expect(201);

    const orderId = createRes.body.id as string;

    await prisma.order.update({
      where: { id: orderId },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });

    const expired = await payments.expireIfDue(orderId);
    expect(expired).toBe(true);

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
    });
    expect(order.paymentStatus).toBe('expired');
    expect(order.status).toBe('cancelled');

    const productAfter = await prisma.product.findUniqueOrThrow({
      where: { id: product.id },
    });
    expect(productAfter.inStock).toBe(stockBefore);

    await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/payments/simulate`)
      .send({ outcome: 'success' })
      .expect(409);
  });

  it('handles concurrent stock reservations safely', async () => {
    const product = await prisma.product.create({
      data: {
        name: `Concurrency Probe ${Date.now()}`,
        shortDescription: 'test',
        inStock: 1,
        allowSellingWhenOutOfStock: false,
        category: 'electronics',
        gbpMinor: 1000,
        eurMinor: 1100,
      },
    });

    const payload = {
      email: 's.whitfield@meridian-demo.com',
      items: [{ productId: product.id, quantity: 1 }],
    };

    const results = await Promise.allSettled([
      request(app.getHttpServer()).post('/api/orders').send(payload),
      request(app.getHttpServer()).post('/api/orders').send(payload),
    ]);

    const statuses = results.map((r) =>
      r.status === 'fulfilled' ? r.value.status : 0,
    );
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.some((s) => s === 409 || s === 400)).toBe(true);
  });

  it('sends confirmation email idempotently without changing payment', async () => {
    const productId = await firstProductId();
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        email: 's.whitfield@meridian-demo.com',
        items: [{ productId, quantity: 1 }],
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/orders/${created.body.id}/payments/simulate`)
      .send({ outcome: 'success' })
      .expect(201);

    await prisma.emailDeliveryLog.deleteMany({
      where: { orderId: created.body.id },
    });

    await mailer.sendOrderConfirmation({
      orderId: created.body.id,
      attempt: 1,
    });
    await mailer.sendOrderConfirmation({
      orderId: created.body.id,
      attempt: 2,
    });

    const sent = await prisma.emailDeliveryLog.findMany({
      where: { orderId: created.body.id, status: 'sent' },
    });
    expect(sent).toHaveLength(1);

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: created.body.id },
    });
    expect(order.paymentStatus).toBe('paid');
  });
});
