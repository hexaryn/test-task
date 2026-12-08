# Production Readiness Checklist

Not implemented in this assessment (by design), but required before real production:

- [ ] Authentication and authorization
- [ ] Real payment service provider + webhook verification + reconciliation
- [ ] Real email provider, templates, bounce/complaint handling
- [ ] Split API and worker deployments; autoscaling policies
- [ ] Managed PostgreSQL (backups, PITR, connection pooling)
- [ ] Managed Redis with persistence/HA appropriate for job durability
- [ ] Outbox relay hardening (idempotent publish, metrics, alerting on lag)
- [ ] Dead-letter queues and operator replay tooling for failed emails/refunds
- [ ] Rate limiting, abuse protection, input size limits at edge
- [ ] Structured logging + metrics + distributed tracing
- [ ] Secrets management (no `.env` in images)
- [ ] CI/CD with migration gates and smoke tests
- [ ] GDPR/data retention policies for orders and email logs
- [ ] Load testing for stock contention and checkout spikes
- [ ] Runbooks for payment/expiry incidents
