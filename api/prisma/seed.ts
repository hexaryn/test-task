import {
  DeliveryCountry,
  OrderCurrency,
  PrismaClient,
  ProductCategory,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.emailDeliveryLog.deleteMany();
  await prisma.outboxMessage.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.paymentAttempt.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customerCoupon.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();

  // Two shoppers + one dormant GB account (no coupons) — asymmetric vs other demos
  const sarah = await prisma.customer.create({
    data: {
      name: 'Sarah Whitfield',
      email: 's.whitfield@meridian-demo.com',
      deliveryCountry: DeliveryCountry.GB,
      orderCurrency: OrderCurrency.GBP,
      completedOrdersCount: 5,
      abandonedOrdersCount: 0,
      coupons: {
        create: [
          {
            code: 'SPRING8',
            expired: false,
            discountPercentage: 8,
            category: null,
          },
          {
            code: 'SOFA20',
            expired: false,
            discountPercentage: 20,
            category: ProductCategory.furniture,
          },
          {
            code: 'X-2023',
            expired: true,
            discountPercentage: 12,
            category: null,
          },
        ],
      },
    },
  });

  const eoin = await prisma.customer.create({
    data: {
      name: 'Eoin Gallagher',
      email: 'eoin.gallagher@meridian.ie',
      deliveryCountry: DeliveryCountry.IE,
      orderCurrency: OrderCurrency.EUR,
      completedOrdersCount: 0,
      abandonedOrdersCount: 0,
      coupons: {
        create: [
          {
            code: 'techie',
            expired: false,
            discountPercentage: 7,
            category: ProductCategory.electronics,
          },
        ],
      },
    },
  });

  await prisma.customer.create({
    data: {
      name: 'Marcus Holt',
      email: 'marcus.holt@meridian-demo.com',
      deliveryCountry: DeliveryCountry.GB,
      orderCurrency: OrderCurrency.GBP,
      completedOrdersCount: 0,
      abandonedOrdersCount: 4,
    },
  });

  // Five SKUs only — no mirrored "7 product" catalogue
  await prisma.product.createMany({
    data: [
      {
        name: 'Live-edge Oak Bench',
        shortDescription: '160cm hallway bench, oiled oak.',
        inStock: 3,
        allowSellingWhenOutOfStock: false,
        category: ProductCategory.furniture,
        gbpMinor: 31200,
        eurMinor: 35800,
      },
      {
        name: 'Standing Desk Converter',
        shortDescription: 'Clamp-on riser, dual surface.',
        inStock: 11,
        allowSellingWhenOutOfStock: false,
        category: ProductCategory.furniture,
        gbpMinor: 14900,
        eurMinor: 16900,
      },
      {
        name: 'Mechanical Keyboard',
        shortDescription: 'Hot-swap TKL, silent reds.',
        inStock: 28,
        allowSellingWhenOutOfStock: false,
        category: ProductCategory.electronics,
        gbpMinor: 11900,
        eurMinor: 13500,
      },
      {
        name: 'Rechargeable Clip Light',
        shortDescription: 'Always orderable; stock may go negative.',
        inStock: 0,
        allowSellingWhenOutOfStock: true,
        category: ProductCategory.furniture,
        gbpMinor: 2400,
        eurMinor: 2700,
      },
      {
        name: 'Print Catalogue (GB)',
        shortDescription: 'Physical brochure — GBP list only.',
        inStock: 50,
        allowSellingWhenOutOfStock: false,
        category: null,
        gbpMinor: 300,
        eurMinor: null,
      },
    ],
  });

  console.log('Seeded customers:', sarah.email, eoin.email, 'marcus.holt@meridian-demo.com');
  console.log('Seeded products: 5');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
