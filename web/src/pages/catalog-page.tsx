import { useQuery } from '@tanstack/react-query'
import { useCart } from '@/cart/cart-context'
import { EmptyState, ErrorState, LoadingState } from '@/components/state-block'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api'
import { formatMoney } from '@/lib/utils'

export function CatalogPage() {
  const { addItem } = useCart()
  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: api.getProducts,
  })

  if (productsQuery.isLoading) return <LoadingState label="Loading products…" />
  if (productsQuery.isError) {
    return (
      <ErrorState
        message={
          productsQuery.error instanceof Error
            ? productsQuery.error.message
            : 'Failed to load products'
        }
      />
    )
  }

  const products = productsQuery.data ?? []
  if (products.length === 0) return <EmptyState message="No products available." />

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold">Product catalog</h1>
        <p className="text-muted">Browse products and add them to your cart.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => {
          const outOfStock =
            product.inStock <= 0 && !product.allowSellingWhenOutOfStock
          return (
            <Card key={product.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle>{product.name}</CardTitle>
                {product.category ? <Badge>{product.category}</Badge> : null}
              </div>
              <CardDescription>{product.shortDescription}</CardDescription>
              <div className="text-sm">
                <div>
                  GBP:{' '}
                  {product.priceList.gbpMinor != null
                    ? formatMoney(product.priceList.gbpMinor, 'GBP')
                    : 'n/a'}
                </div>
                <div>
                  EUR:{' '}
                  {product.priceList.eurMinor != null
                    ? formatMoney(product.priceList.eurMinor, 'EUR')
                    : 'n/a'}
                </div>
              </div>
              <div className="text-xs text-muted">
                Stock: {product.inStock}
                {product.allowSellingWhenOutOfStock ? ' · oversell allowed' : ''}
              </div>
              <Button
                className="mt-auto"
                disabled={outOfStock}
                onClick={() =>
                  addItem({
                    productId: product.id,
                    name: product.name,
                    gbpMinor: product.priceList.gbpMinor,
                    eurMinor: product.priceList.eurMinor,
                  })
                }
              >
                {outOfStock ? 'Out of stock' : 'Add to cart'}
              </Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
