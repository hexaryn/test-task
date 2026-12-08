import { Link } from 'react-router-dom'
import { useCart } from '@/cart/cart-context'
import { EmptyState } from '@/components/state-block'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatMoney } from '@/lib/utils'

export function CartPage() {
  const { items, updateQuantity, removeItem, clear } = useCart()

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold">Cart</h1>
        <EmptyState message="Your cart is empty. Add products from the catalog." />
        <Link to="/">
          <Button>Browse catalog</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Cart</h1>
        <Button variant="secondary" onClick={clear}>
          Clear cart
        </Button>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.productId} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{item.name}</CardTitle>
              <p className="text-sm text-muted">
                GBP {item.gbpMinor != null ? formatMoney(item.gbpMinor, 'GBP') : 'n/a'} · EUR{' '}
                {item.eurMinor != null ? formatMoney(item.eurMinor, 'EUR') : 'n/a'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                className="w-20"
                value={item.quantity}
                onChange={(e) =>
                  updateQuantity(item.productId, Number(e.target.value) || 1)
                }
              />
              <Button variant="ghost" onClick={() => removeItem(item.productId)}>
                Remove
              </Button>
            </div>
          </Card>
        ))}
      </div>
      <Link to="/checkout">
        <Button size="lg">Proceed to checkout</Button>
      </Link>
    </div>
  )
}
