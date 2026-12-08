# AI-Assisted Development Summary

Cursor was used as a coding assistant while implementing Meridian Commerce orders. Business rules from the assessment brief were reviewed before accepting generated changes.

## How AI helped

1. **Requirements clarity** — Turned the brief into explicit order/payment/email rules and open assumptions.
2. **Architecture** — Explored Nest + Prisma + outbox + BullMQ options for multi-instance and restart safety.
3. **Implementation** — Scaffolded modules, schema, workers, and the React checkout UI.
4. **Validation** — Drafted Jest, e2e, and Vitest coverage for pricing, payments, and refunds.
5. **Debugging** — Helped isolate BullMQ job id restrictions, outbox publish errors, and Jest ESM friction.

## Example prompts

- “Map the assessment brief into order creation, payment expiry, email, and refund rules.”
- “Implement NestJS + Prisma with Redis/BullMQ and a transactional outbox for side effects.”
- “Payment must not wait for email; expire unpaid orders after 10 minutes without depending on the browser.”
- “Custom BullMQ job ids cannot contain `:` — fix the outbox relay.”
- “Add tests for VAT, coupons, payment races, expiry, email retries, and refunds.”

## Ownership

Generated code was run against Docker Postgres/Redis, migrations, seed data, and automated tests; failures were fixed before treating the work as done.
