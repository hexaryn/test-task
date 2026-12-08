import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useCart } from '@/cart/cart-context'
import {
  EmptyState,
  ErrorState,
  SuccessState,
} from '@/components/state-block'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError, api } from '@/lib/api'
import { formatMoney } from '@/lib/utils'

const schema = z.object({
  email: z.email(),
  couponCode: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

export function CheckoutPage() {
  const { items, clear } = useCart()
  const navigate = useNavigate()
  const [lookupEmail, setLookupEmail] = useState('')
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', couponCode: '' },
  })

  const customerQuery = useQuery({
    queryKey: ['customer', lookupEmail],
    queryFn: () => api.getCustomerByEmail(lookupEmail),
    enabled: lookupEmail.length > 3,
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: api.createOrder,
    onSuccess: (order) => {
      clear()
      navigate(`/orders/${order.id}`)
    },
  })

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Checkout</h1>
        <EmptyState message="Add items to your cart before checking out." />
        <Link to="/">
          <Button>Browse catalog</Button>
        </Link>
      </div>
    )
  }

  const onSubmit = form.handleSubmit((values) => {
    createMutation.mutate({
      email: values.email,
      couponCode: values.couponCode?.trim() || undefined,
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
    })
  })

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Checkout</h1>
        <Card className="space-y-4">
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Customer email</Label>
              <div className="flex gap-2">
                <Input id="email" {...form.register('email')} placeholder="s.whitfield@meridian-demo.com" />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setLookupEmail(form.getValues('email').trim())}
                >
                  Validate
                </Button>
              </div>
              {form.formState.errors.email ? (
                <p className="text-sm text-danger">{form.formState.errors.email.message}</p>
              ) : null}
            </div>

            {customerQuery.isError ? (
              <ErrorState
                message={
                  customerQuery.error instanceof ApiError
                    ? customerQuery.error.message
                    : 'Customer lookup failed'
                }
              />
            ) : null}

            {customerQuery.data ? (
              <SuccessState
                message={`Found ${customerQuery.data.name} · ${customerQuery.data.deliveryCountry} · ${customerQuery.data.orderCurrency}`}
              />
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="couponCode">Coupon code (optional)</Label>
              <Input id="couponCode" {...form.register('couponCode')} placeholder="SPRING8" />
            </div>

            {customerQuery.data ? (
              <div className="flex flex-wrap gap-2">
                {customerQuery.data.discountCoupons
                  .filter((c) => !c.expired && !c.consumed)
                  .map((coupon) => (
                    <button
                      key={coupon.id}
                      type="button"
                      onClick={() => form.setValue('couponCode', coupon.code)}
                    >
                      <Badge className="cursor-pointer hover:bg-primary hover:text-primary-foreground">
                        {coupon.code} · {coupon.discountPercentage}%
                        {coupon.category ? ` · ${coupon.category}` : ''}
                      </Badge>
                    </button>
                  ))}
              </div>
            ) : null}

            {createMutation.isError ? (
              <ErrorState
                message={
                  createMutation.error instanceof ApiError
                    ? createMutation.error.message
                    : 'Order creation failed'
                }
              />
            ) : null}

            <Button type="submit" disabled={createMutation.isPending} size="lg">
              {createMutation.isPending ? 'Creating order…' : 'Place order'}
            </Button>
          </form>
        </Card>
      </div>

      <Card className="h-fit space-y-3">
        <CardTitle>Order summary</CardTitle>
        <CardDescription>
          Final VAT and discounts are calculated server-side using the customer&apos;s
          country and currency.
        </CardDescription>
        <ul className="space-y-2 text-sm">
          {items.map((item) => (
            <li key={item.productId} className="flex justify-between gap-3">
              <span>
                {item.name} × {item.quantity}
              </span>
              <span className="text-muted">
                {item.gbpMinor != null ? formatMoney(item.gbpMinor * item.quantity, 'GBP') : '—'}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
