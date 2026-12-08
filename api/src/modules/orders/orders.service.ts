import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeliveryCountry, Prisma, ProductCategory } from '@prisma/client';
import {
  calculateOrderPricing,
  getUnitPriceMinor,
  type CouponInput,
} from '../../domain/pricing';
import { assertPurchasableQuantity } from '../../domain/stock';
import { vatRateBpsForCountry } from '../../domain/vat';
import type { AppEnv } from '../../shared/config/env.validation';
import {
  DomainError,
  NotFoundError,
} from '../../shared/errors/domain.error';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { OUTBOX_TYPES } from '../../shared/queues/queue.constants';
import { CreateOrderDto } from './dto/create-order.dto';
import { mapOrder } from './orders.mapper';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<AppEnv, true>,
  ) {}

  async create(dto: CreateOrderDto) {
    const email = dto.email.trim().toLowerCase();
    const expiryMinutes = this.config.get('PAYMENT_EXPIRY_MINUTES', {
      infer: true,
    });

    const customer = await this.prisma.customer.findUnique({
      where: { email },
      include: { coupons: true },
    });

    if (!customer) {
      throw new NotFoundError(
        `Customer with email "${email}" was not found`,
        'CUSTOMER_NOT_FOUND',
      );
    }

    if (
      customer.deliveryCountry !== DeliveryCountry.GB &&
      customer.deliveryCountry !== DeliveryCountry.IE
    ) {
      throw new DomainError(
        'UNSUPPORTED_COUNTRY',
        'Orders are only supported in GB and IE',
      );
    }

    // Merge duplicate product lines
    const quantityByProduct = new Map<string, number>();
    for (const item of dto.items) {
      quantityByProduct.set(
        item.productId,
        (quantityByProduct.get(item.productId) ?? 0) + item.quantity,
      );
    }
    const mergedItems = [...quantityByProduct.entries()].map(
      ([productId, quantity]) => ({ productId, quantity }),
    );

    const productIds = mergedItems.map((i) => i.productId);

    const order = await this.prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      const lineInputs = mergedItems.map((item) => {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new NotFoundError(
            `Product ${item.productId} not found`,
            'PRODUCT_NOT_FOUND',
          );
        }

        const unitPriceMinor = getUnitPriceMinor(
          customer.orderCurrency,
          product.gbpMinor,
          product.eurMinor,
        );
        if (unitPriceMinor === null) {
          throw new DomainError(
            'PRICE_UNAVAILABLE',
            `Product "${product.name}" has no ${customer.orderCurrency} price`,
          );
        }

        try {
          assertPurchasableQuantity({
            inStock: product.inStock,
            allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
            quantity: item.quantity,
          });
        } catch (error) {
          if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
            throw new DomainError(
              'INSUFFICIENT_STOCK',
              `Insufficient stock for product "${product.name}"`,
              409,
            );
          }
          if (error instanceof Error && error.message === 'INVALID_QUANTITY') {
            throw new DomainError(
              'INVALID_QUANTITY',
              'Quantity must be a positive integer',
            );
          }
          throw error;
        }

        return {
          productId: product.id,
          productName: product.name,
          productCategory: product.category,
          quantity: item.quantity,
          unitPriceMinor,
          allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
        };
      });

      let coupon: CouponInput | null = null;
      let couponId: string | null = null;

      if (dto.couponCode) {
        const found = customer.coupons.find(
          (c) => c.code.toUpperCase() === dto.couponCode!.toUpperCase(),
        );
        if (!found) {
          throw new DomainError(
            'COUPON_NOT_FOUND',
            'Coupon code is not valid for this customer',
          );
        }
        if (found.expired || found.consumedAt) {
          throw new DomainError(
            'COUPON_INELIGIBLE',
            'Coupon is expired or already used',
          );
        }
        coupon = {
          code: found.code,
          discountPercentage: found.discountPercentage,
          category: found.category,
        };
        couponId = found.id;
      }

      let pricing;
      try {
        pricing = calculateOrderPricing({
          lines: lineInputs,
          vatRateBps: vatRateBpsForCountry(customer.deliveryCountry),
          coupon,
        });
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === 'COUPON_NO_ELIGIBLE_LINES'
        ) {
          throw new DomainError(
            'COUPON_NO_ELIGIBLE_LINES',
            'Coupon does not apply to any items in the order',
          );
        }
        throw error;
      }

      // Reserve stock with concurrency-safe updates
      for (const line of lineInputs) {
        if (line.allowSellingWhenOutOfStock) {
          await tx.product.update({
            where: { id: line.productId },
            data: { inStock: { decrement: line.quantity } },
          });
        } else {
          const updated = await tx.product.updateMany({
            where: {
              id: line.productId,
              inStock: { gte: line.quantity },
            },
            data: { inStock: { decrement: line.quantity } },
          });
          if (updated.count !== 1) {
            throw new DomainError(
              'INSUFFICIENT_STOCK',
              `Insufficient stock for product ${line.productId}`,
              409,
            );
          }
        }
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + expiryMinutes * 60_000);

      const created = await tx.order.create({
        data: {
          customerId: customer.id,
          customerEmail: customer.email,
          customerName: customer.name,
          deliveryCountry: customer.deliveryCountry,
          currency: customer.orderCurrency,
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          vatRateBps: pricing.vatRateBps,
          itemsNetMinor: pricing.itemsNetMinor,
          discountTotalMinor: pricing.discountTotalMinor,
          netAfterDiscountMinor: pricing.netAfterDiscountMinor,
          taxTotalMinor: pricing.taxTotalMinor,
          payableMinor: pricing.payableMinor,
          couponCode: pricing.couponCode,
          couponPercent: pricing.couponPercent,
          couponId,
          expiresAt,
          items: {
            create: pricing.lines.map((line) => ({
              productId: line.productId,
              productName: line.productName,
              productCategory: line.productCategory as ProductCategory | null,
              quantity: line.quantity,
              unitPriceMinor: line.unitPriceMinor,
              lineNetMinor: line.lineNetMinor,
              lineDiscountMinor: line.lineDiscountMinor,
              discountedNetMinor: line.discountedNetMinor,
              lineVatMinor: line.lineVatMinor,
              lineGrossMinor: line.lineGrossMinor,
            })),
          },
        },
        include: {
          items: true,
          paymentAttempts: true,
          refunds: true,
        },
      });

      await tx.outboxMessage.create({
        data: {
          type: OUTBOX_TYPES.ORDER_CREATED,
          dedupeKey: `order.created:${created.id}`,
          payload: {
            orderId: created.id,
            expiresAt: expiresAt.toISOString(),
          },
        },
      });

      this.logger.log(`Order ${created.id} created for ${customer.email}`);
      return created;
    });

    return mapOrder(order);
  }

  async findAll() {
    const orders = await this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        paymentAttempts: { orderBy: { createdAt: 'asc' } },
        refunds: true,
      },
    });
    return orders.map(mapOrder);
  }

  async findById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        paymentAttempts: { orderBy: { createdAt: 'asc' } },
        refunds: true,
      },
    });
    if (!order) {
      throw new NotFoundError(`Order ${id} not found`, 'ORDER_NOT_FOUND');
    }
    return mapOrder(order);
  }

  async getOrderEntity(id: string, tx?: Prisma.TransactionClient) {
    const db = tx ?? this.prisma;
    const order = await db.order.findUnique({
      where: { id },
      include: {
        items: true,
        paymentAttempts: true,
        refunds: true,
      },
    });
    if (!order) {
      throw new NotFoundError(`Order ${id} not found`, 'ORDER_NOT_FOUND');
    }
    return order;
  }
}
