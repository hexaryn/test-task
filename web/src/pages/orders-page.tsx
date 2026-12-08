import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState } from '@/components/state-block'
import { Badge } from '@/components/ui/badge'
import { Card, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api'
import { formatMoney } from '@/lib/utils'

export function OrdersPage() {
  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: api.getOrders,
  })

  if (ordersQuery.isLoading) return <LoadingState label="Loading orders…" />
  if (ordersQuery.isError) {
    return (
      <ErrorState
        message={
          ordersQuery.error instanceof Error
            ? ordersQuery.error.message
            : 'Failed to load orders'
        }
      />
    )
  }

  const orders = ordersQuery.data ?? []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold">Orders</h1>
        <p className="text-muted">Previously created orders and their statuses.</p>
      </div>
      {orders.length === 0 ? (
        <EmptyState message="No orders yet." />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link key={order.id} to={`/orders/${order.id}`}>
              <Card className="transition hover:border-primary/40">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-base">{order.id}</CardTitle>
                    <p className="text-sm text-muted">
                      {order.customerName} · {order.customerEmail}
                    </p>
                    <p className="text-xs text-muted">
                      Created {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>order: {order.status}</Badge>
                    <Badge>payment: {order.paymentStatus}</Badge>
                    <span className="font-medium">
                      {formatMoney(order.payableMinor, order.currency)}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
