# Technical Decisions

## Modular NestJS monolith

Chosen over microservices to keep local operation simple while still showing clear domain boundaries and independently scalable workers via queues.

## Prisma + PostgreSQL

Prisma provides typed access and migrations. PostgreSQL is the single source of truth for orders, stock, coupons, and the transactional outbox.

## Transactional outbox + BullMQ

Payment/order side effects are written to `outbox_messages` in the same DB transaction as state changes. A relay publishes to Redis/BullMQ. This avoids “DB committed but queue message lost” gaps.

## Integer minor-unit money

All calculations use integers with half-up rounding to avoid IEEE float drift.

## Conditional updates for payment/expiry races

`updateMany` with status + `expiresAt` predicates guarantees exactly one of pay/expire wins under concurrency.

## Stock reservation at create

Stock is decremented when an unpaid order is created and restored on expiry. Oversell products may go negative.

## Coupon consumption on payment

Coupons are validated at create, snapshotted on the order, and claimed (`consumedAt`) only when payment succeeds—preventing reuse across concurrent paid orders.

## Frontend choices

React + Vite for speed, TanStack Query for server state, React Hook Form + Zod for checkout validation, Tailwind with lightweight shadcn-style primitives for consistent UI without a heavy design system.
