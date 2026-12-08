# Database Schema

PostgreSQL schema managed by Prisma (`api/prisma/schema.prisma`).

## Entities

### `customers`
Existing customer master data used at checkout.

- Unique `email`
- `deliveryCountry` (`GB` | `IE`)
- `orderCurrency` (`GBP` | `EUR`)
- `completedOrdersCount`, `abandonedOrdersCount`

### `customer_coupons`
Coupons owned by a customer.

- Unique `(customerId, code)`
- `expired`, `discountPercentage`, nullable `category`
- `consumedAt` set on successful payment

### `products`
Catalog with dual-currency minor-unit prices.

- `gbpMinor`, `eurMinor` nullable
- `inStock`, `allowSellingWhenOutOfStock`
- nullable `category`

### `orders`
Immutable commercial snapshot + lifecycle.

- Customer snapshot fields
- Money totals in integer minor units
- `vatRateBps`
- Coupon snapshot (`couponCode`, `couponPercent`, `couponId`)
- `status`, `paymentStatus`
- `expiresAt` (UTC) drives 10-minute unpaid expiry
- Indexes on `(paymentStatus, expiresAt)`, `createdAt`, `customerEmail`

### `order_items`
Per-line immutable pricing snapshot (net, discount, VAT, gross).

### `payment_attempts`
Audit log of simulated success/failure attempts.

### `refunds`
One full refund per order (`orderId` unique).

### `outbox_messages`
Transactional outbox.

- Unique `dedupeKey`
- `type`, `payload`, `status` (`pending` | `published` | `failed`)
- Indexed by `(status, createdAt)`

### `email_delivery_logs`
Simulated email attempts (`sent` / `failed`) for observability and idempotent success checks.

## Money

All monetary columns are integers (minor units). No floating types.
