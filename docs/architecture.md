# Architecture — Meridian Commerce Orders

## High-level production architecture

```text
                 ┌──────────────────────────┐
                 │   Meridian React SPA     │
                 │ catalog→cart→checkout UI │
                 └────────────┬─────────────┘
                              │ REST / JSON
                 ┌────────────▼─────────────┐
                 │   NestJS API replicas    │
                 │  modules: customers,     │
                 │  products, orders,       │
                 │  payments, refunds,      │
                 │  notifications, health   │
                 └────────────┬─────────────┘
                              │ Prisma TX
                 ┌────────────▼─────────────┐
                 │       PostgreSQL         │
                 │  orders + outbox_messages│
                 └────────────┬─────────────┘
                              │ poll pending outbox
                 ┌────────────▼─────────────┐
                 │     Outbox Relay         │
                 │   (BullMQ scheduled)     │
                 └────────────┬─────────────┘
                              │
                 ┌────────────▼─────────────┐
                 │     Redis / BullMQ       │
                 └────────────┬─────────────┘
           ┌──────────────────┼──────────────────┐
           ▼                  ▼                  ▼
   order-expiration   email-confirmation   refund-processing
   (+ expiry sweep)   (retry/backoff)      (simulated PSP)
```

## Component responsibilities

| Component | Responsibility |
|---|---|
| React SPA | Browse, cart, checkout, order management UX |
| NestJS API | Synchronous commands/queries; transactional writes |
| PostgreSQL | System of record; outbox durability |
| Outbox relay | Publish committed events to queues at least once |
| BullMQ workers | Expire payments, send emails, simulate refund settlement |
| Redis | Job broker / delayed jobs |
| Simulated mailer | Logs + `email_delivery_logs` persistence |

## Local vs production

| Concern | Local implementation | Production addition |
|---|---|---|
| API + workers | Single Nest process | Split API / worker deployments |
| Postgres / Redis | Docker Compose | Managed services, HA, backups |
| Payments | Simulated success/failure endpoints | PSP + webhooks + signatures |
| Email | Simulated adapter | SES/SendGrid + templates + bounce handling |
| Auth | Out of scope | AuthN/Z gateway |
| Outbox relay | BullMQ repeatable poll every 2s | CDC/Debezium or dedicated relay service |
| Observability | Nest logs | Metrics, tracing, alerts, DLQ dashboards |

## Reliability notes

- Payment success commits order state + outbox row in one DB transaction, then returns.
- Email sending never blocks payment HTTP completion.
- Unpaid orders expire via delayed BullMQ job plus a 60s safety sweep (survives Redis flush if `expiresAt` remains in Postgres).
- Conditional SQL updates enforce single-flight between pay and expire.
