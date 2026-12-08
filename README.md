# Meridian Commerce — Orders

NestJS + Prisma checkout demo: catalog, cart, simulated card outcomes, confirmation email (outbox → BullMQ), refunds.

## Run

```bash
docker compose up -d
cd api && cp .env.example .env && npm i
npx prisma migrate deploy && npm run prisma:seed && npm run start:dev
cd ../web && npm i && npm run dev
```

API `http://localhost:3000` · Web `http://localhost:5173`

Demo: `s.whitfield@meridian-demo.com` (GB), `eoin.gallagher@meridian.ie` (IE).  
Coupons: `SPRING8`, `SOFA20`, `techie` (expired: `X-2023`).

## Tests

```bash
cd api && CI=1 npm test -- --forceExit && CI=1 npm run test:e2e
cd web && npm test
```

## Docs

[Architecture](./docs/architecture.md) · [Schema](./docs/database-schema.md) · [Decisions](./docs/technical-decisions.md) · [Assumptions](./docs/business-assumptions.md) · [Production](./docs/production-readiness.md)
