import { Search, ShoppingCart } from 'lucide-react'

export default function Navbar({ search, onSearch, cartCount, total }) {
  return (
    <header className="bg-leaf text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3">
          <ShoppingCart size={40} />
          <div>
            <h1 className="text-3xl font-extrabold leading-none">
              Quick<span className="text-mango">Mart</span>
            </h1>
            <p className="text-sm">Smart Grocery Shopping</p>
          </div>
        </div>

        <label className="order-3 flex w-full items-center gap-3 rounded-full bg-white px-5 py-3 text-ink md:order-none md:w-2/5">
          <Search size={20} />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search for products..."
            className="w-full outline-none"
          />
        </label>

        <div className="flex items-center gap-3 font-bold">
          <div className="relative">
            <ShoppingCart size={30} />
            <span className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-xs">
              {cartCount}
            </span>
          </div>
          ₹{total}
        </div>
      </div>
    </header>
  )
}