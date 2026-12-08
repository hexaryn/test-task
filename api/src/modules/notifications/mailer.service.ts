import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnv } from '../../shared/config/env.validation';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { formatMajor } from '../../domain/money';

export type ConfirmationEmailPayload = {
  orderId: string;
  attempt: number;
};

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  async sendOrderConfirmation(payload: ConfirmationEmailPayload) {
    const existingSuccess = await this.prisma.emailDeliveryLog.findFirst({
      where: { orderId: payload.orderId, status: 'sent' },
    });
    if (existingSuccess) {
      this.logger.log(
        `Confirmation email already sent for order ${payload.orderId}; skipping`,
      );
      return { skipped: true };
    }

    const order = await this.prisma.order.findUnique({
      where: { id: payload.orderId },
      include: { items: true },
    });
    if (!order) {
      this.logger.warn(
        `Order ${payload.orderId} missing while sending confirmation`,
      );
      return { skipped: true };
    }

    const subject = `Order confirmation ${order.id}`;
    const lines = order.items
      .map(
        (item) =>
          `- ${item.productName} x${item.quantity} @ ${formatMajor(item.unitPriceMinor, order.currency)} = ${formatMajor(item.lineGrossMinor, order.currency)}`,
      )
      .join('\n');

    const body = [
      `Hello ${order.customerName},`,
      '',
      `Thank you for your order ${order.id}.`,
      `Delivery country: ${order.deliveryCountry}`,
      `Currency: ${order.currency}`,
      '',
      'Items:',
      lines,
      '',
      `Discount: ${formatMajor(order.discountTotalMinor, order.currency)}`,
      `VAT: ${formatMajor(order.taxTotalMinor, order.currency)}`,
      `Total payable: ${formatMajor(order.payableMinor, order.currency)}`,
      '',
      'This is a simulated Meridian confirmation email.',
    ].join('\n');

    const failureRate = this.config.get('EMAIL_SIMULATE_FAILURE_RATE', {
      infer: true,
    });
    if (failureRate > 0 && Math.random() < failureRate) {
      await this.prisma.emailDeliveryLog.create({
        data: {
          orderId: order.id,
          toEmail: order.customerEmail,
          subject,
          body,
          status: 'failed',
          attempt: payload.attempt,
          error: 'Simulated transient email failure',
        },
      });
      throw new Error('Simulated transient email failure');
    }

    this.logger.log(
      `Simulated email to ${order.customerEmail}: ${subject}\n${body}`,
    );

    await this.prisma.emailDeliveryLog.create({
      data: {
        orderId: order.id,
        toEmail: order.customerEmail,
        subject,
        body,
        status: 'sent',
        attempt: payload.attempt,
      },
    });

    return { skipped: false };
  }
}
