# Business Assumptions

These fill gaps left intentionally incomplete in the assessment brief.

1. **VAT**: standard rate `GB = 20%`, `IE = 23%`, applied to post-discount net per line.
2. **Delivery country / currency**: taken from the existing customer record at order creation and snapshotted.
3. **Coupon `category = null`**: unrestricted (applies to all lines).
4. **One coupon per order**, percentage off eligible net lines only.
5. **Coupon consumption**: on successful payment, not at create.
6. **Stock**: reserved on create; restored on expiry; **not** restored on refund.
7. **Oversell**: when `allowSellingWhenOutOfStock` is true, `inStock` may become negative.
8. **Failed payment**: order remains payable until success or expiry.
9. **Counters**: payment success increments `completedOrdersCount`; expiry increments `abandonedOrdersCount`; refund does not change counters.
10. **Refunds**: full only; completed immediately in DB with async simulated settlement job.
11. **Email retries**: up to 5 attempts with delays 0 / 30s / 2m / 10m / 30m.
12. **Auth**: out of scope; knowing a seeded email is sufficient to place orders.
