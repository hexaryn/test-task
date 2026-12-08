import { Link, NavLink, Outlet } from 'react-router-dom'
import { useCart } from '@/cart/cart-context'
import { Badge } from '@/components/ui/badge'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm ${isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-white/70'}`

export function Layout() {
  const { totalCount } = useCart()

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-6">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/" className="text-2xl font-semibold tracking-tight">
            Meridian Commerce
          </Link>
          <p className="text-sm text-muted">Orders & checkout</p>
        </div>
        <nav className="flex flex-wrap items-center gap-2">
          <NavLink to="/" end className={linkClass}>
            Catalog
          </NavLink>
          <NavLink to="/cart" className={linkClass}>
            Cart
            {totalCount > 0 ? (
              <Badge className="ml-2 border-none bg-accent text-white">{totalCount}</Badge>
            ) : null}
          </NavLink>
          <NavLink to="/checkout" className={linkClass}>
            Checkout
          </NavLink>
          <NavLink to="/orders" className={linkClass}>
            Orders
          </NavLink>
        </nav>
      </header>
      <Outlet />
    </div>
  )
}
