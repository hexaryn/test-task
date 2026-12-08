export type Product = {
  id: string
  name: string
  shortDescription: string
  inStock: number
  allowSellingWhenOutOfStock: boolean
  category: 'furniture' | 'electronics' | null
  priceList: {
    gbpMinor?: number
    eurMinor?: number
  }
}

export type Customer = {
  id: string
  name: string
  email: string
  deliveryCountry: 'GB' | 'IE'
  orderCurrency: 'GBP' | 'EUR'
  completedOrdersCount: number
  abandonedOrdersCount: number
  discountCoupons: Array<{
    id: string
    code: string
    expired: boolean
    discountPercentage: number
    category: 'furniture' | 'electronics' | null
    consumed: boolean
  }>
}

export type Order = {
  id: string
  customerEmail: string
  customerName: string
  deliveryCountry: 'GB' | 'IE'
  currency: 'GBP' | 'EUR'
  status: 'awaiting_payment' | 'paid' | 'cancelled' | 'refunded'
  paymentStatus: 'pending' | 'paid' | 'expired' | 'refunded'
  vatRateBps: number
  itemsNetMinor: number
  discountTotalMinor: number
  netAfterDiscountMinor: number
  taxTotalMinor: number
  payableMinor: number
  couponCode: string | null
  couponPercent: number | null
  expiresAt: string
  paidAt: string | null
  cancelledAt: string | null
  refundedAt: string | null
  createdAt: string
  items: Array<{
    id: string
    productId: string
    productName: string
    productCategory: 'furniture' | 'electronics' | null
    quantity: number
    unitPriceMinor: number
    lineNetMinor: number
    lineDiscountMinor: number
    discountedNetMinor: number
    lineVatMinor: number
    lineGrossMinor: number
  }>
  paymentAttempts: Array<{
    id: string
    outcome: 'success' | 'failure'
    createdAt: string
  }>
  refunds: Array<{
    id: string
    amountMinor: number
    status: string
    createdAt: string
  }>
  availableActions: Array<
    'simulate_payment_success' | 'simulate_payment_failure' | 'request_refund'
  >
}

export class ApiError extends Error {
  statusCode: number
  code: string

  constructor(statusCode: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.code = code
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    let payload: { code?: string; message?: string } = {}
    try {
      payload = await response.json()
    } catch {
      // ignore
    }
    throw new ApiError(
      response.status,
      payload.code ?? 'HTTP_ERROR',
      payload.message ?? `Request failed with ${response.status}`,
    )
  }

  return response.json() as Promise<T>
}

export const api = {
  getProducts: () => request<Product[]>('/api/products'),
  getCustomerByEmail: (email: string) =>
    request<Customer>(`/api/customers/by-email?email=${encodeURIComponent(email)}`),
  getOrders: () => request<Order[]>('/api/orders'),
  getOrder: (id: string) => request<Order>(`/api/orders/${id}`),
  createOrder: (body: {
    email: string
    items: Array<{ productId: string; quantity: number }>
    couponCode?: string
  }) =>
    request<Order>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  simulatePayment: (orderId: string, outcome: 'success' | 'failure') =>
    request<Order>(`/api/orders/${orderId}/payments/simulate`, {
      method: 'POST',
      body: JSON.stringify({ outcome }),
    }),
  refundOrder: (orderId: string) =>
    request<Order>(`/api/orders/${orderId}/refunds`, { method: 'POST' }),
}
