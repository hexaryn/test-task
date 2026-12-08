import { availableActions } from './order-actions';

describe('availableActions', () => {
  const future = new Date(Date.now() + 60_000);
  const past = new Date(Date.now() - 60_000);

  it('allows payment simulation while pending and unexpired', () => {
    expect(
      availableActions({
        status: 'awaiting_payment',
        paymentStatus: 'pending',
        expiresAt: future,
      }),
    ).toEqual(['simulate_payment_success', 'simulate_payment_failure']);
  });

  it('blocks payment after expiry time', () => {
    expect(
      availableActions({
        status: 'awaiting_payment',
        paymentStatus: 'pending',
        expiresAt: past,
      }),
    ).toEqual([]);
  });

  it('allows refund for paid orders', () => {
    expect(
      availableActions({
        status: 'paid',
        paymentStatus: 'paid',
        expiresAt: past,
      }),
    ).toEqual(['request_refund']);
  });
});
