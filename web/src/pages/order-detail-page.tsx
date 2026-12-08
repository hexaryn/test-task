import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ErrorState, LoadingState, SuccessState } from '@/components/state-block'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { ApiError, api } from '@/lib/api'
import { formatMoney } from '@/lib/utils'

export function OrderDetailPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()

  const orderQuery = useQuery({
    queryKey: ['order', id],
    queryFn: () => api.getOrder(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const order = query.state.data
      if (
        order &&
        order.status === 'awaiting_payment' &&
        order.paymentStatus === 'pending'
      ) {
        return 5_000
      }
      return false
    },
  })

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['order', id] })
    await queryClient.invalidateQueries({ queryKey: ['orders'] })
  }

  const payMutation = useMutation({
    mutationFn: (outcome: 'success' | 'failure') => api.simulatePayment(id, outcome),
    onSuccess: invalidate,
  })

  const refundMutation = useMutation({
    mutationFn: () => api.refundOrder(id),
    onSuccess: invalidate,
  })

  if (orderQuery.isLoading) return <LoadingState label="Loading order…" />
  if (orderQuery.isError || !orderQuery.data) {
    return (
      <ErrorState
        message={
          orderQuery.error instanceof Error
            ? orderQuery.error.message
            : 'Order not found'
        }
      />
    )
  }

  const order = orderQuery.data
  const actionError =
    (payMutation.error instanceof ApiError && payMutation.error.message) ||
    (refundMutation.error instanceof ApiError && refundMutation.error.message) ||
    null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Order detail</h1>
          <p className="font-mono text-sm text-muted">{order.id}</p>
        </div>
        <Link to="/orders">
          <Button variant="secondary">Back to orders</Button>
        </Link>
      </div>

      <Card className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge>order: {order.status}</Badge>
          <Badge>payment: {order.paymentStatus}</Badge>
          <Badge>
            {order.deliveryCountry} · {order.currency}
          </Badge>
          {(order.paymentAttempts?.filter((a) => a.outcome === 'failure').length ?? 0) >
          0 ? (
            <Badge className="border-danger/40 bg-red-50 text-danger">
              failed attempts:{' '}
              {order.paymentAttempts.filter((a) => a.outcome === 'failure').length}
            </Badge>
          ) : null}
        </div>
        <p className="text-sm">
          {order.customerName} · {order.customerEmail}
        </p>
        <p className="text-sm text-muted">
          Expires at {new Date(order.expiresAt).toLocaleString()} (UTC stored server-side)
        </p>
        {order.couponCode ? (
          <p className="text-sm">
            Coupon {order.couponCode} ({order.couponPercent}%)
          </p>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <CardTitle>Items</CardTitle>
        <ul className="space-y-2 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="grid gap-1 border-b border-border pb-2 last:border-none">
              <div className="flex justify-between gap-3">
                <span>
                  {item.productName} × {item.quantity}
                </span>
                <span>{formatMoney(item.lineGrossMinor, order.currency)}</span>
              </div>
              <div className="text-xs text-muted">
                Net {formatMoney(item.lineNetMinor, order.currency)} · Discount{' '}
                {formatMoney(item.lineDiscountMinor, order.currency)} · VAT{' '}
                {formatMoney(item.lineVatMinor, order.currency)}
              </div>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between">
            <span>Items net</span>
            <span>{formatMoney(order.itemsNetMinor, order.currency)}</span>
          </div>
          <div className="flex justify-between">
            <span>Discount</span>
            <span>-{formatMoney(order.discountTotalMinor, order.currency)}</span>
          </div>
          <div className="flex justify-between">
            <span>VAT ({(order.vatRateBps / 100).toFixed(2)}%)</span>
            <span>{formatMoney(order.taxTotalMinor, order.currency)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <span>Payable</span>
            <span>{formatMoney(order.payableMinor, order.currency)}</span>
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Payment attempts</CardTitle>
        {(order.paymentAttempts?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted">No payment attempts yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {order.paymentAttempts.map((attempt, index) => (
              <li
                key={attempt.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 last:border-none"
              >
                <div className="flex items-center gap-2">
                  <span className="text-muted">#{index + 1}</span>
                  <Badge
                    className={
                      attempt.outcome === 'failure'
                        ? 'border-danger/40 bg-red-50 text-danger'
                        : 'border-success/30 bg-emerald-50 text-success'
                    }
                  >
                    {attempt.outcome}
                  </Badge>
                </div>
                <span className="text-xs text-muted">
                  {new Date(attempt.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted">
          A failed attempt is recorded, but the order stays payable until success, expiry, or
          refund.
        </p>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Actions</CardTitle>
        <div className="flex flex-wrap gap-2">
          {order.availableActions.includes('simulate_payment_success') ? (
            <Button
              onClick={() => payMutation.mutate('success')}
              disabled={payMutation.isPending}
            >
              Simulate payment success
            </Button>
          ) : null}
          {order.availableActions.includes('simulate_payment_failure') ? (
            <Button
              variant="secondary"
              onClick={() => payMutation.mutate('failure')}
              disabled={payMutation.isPending}
            >
              Simulate payment failure
            </Button>
          ) : null}
          {order.availableActions.includes('request_refund') ? (
            <Button
              variant="danger"
              onClick={() => refundMutation.mutate()}
              disabled={refundMutation.isPending}
            >
              Request full refund
            </Button>
          ) : null}
          {order.availableActions.length === 0 ? (
            <p className="text-sm text-muted">No actions available for this order.</p>
          ) : null}
        </div>
        {actionError ? <ErrorState message={actionError} /> : null}
        {payMutation.isSuccess && payMutation.variables === 'success' ? (
          <SuccessState message="Payment succeeded. Confirmation email is processed asynchronously." />
        ) : null}
        {payMutation.isSuccess && payMutation.variables === 'failure' ? (
          <ErrorState message="Payment failed. The attempt was saved — order is still awaiting payment, try again or wait for expiry." />
        ) : null}
        {refundMutation.isSuccess ? (
          <SuccessState message="Full refund completed." />
        ) : null}
      </Card>
    </div>
  )
}
