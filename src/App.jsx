import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import OrderTracker from './components/OrderTracker'


const CATS = {
  groceries: 'Grocery & Kitchen',
  beauty: 'Beauty',
  'skin-care': 'Skin Care',
  fragrances: 'Perfumes',
  'kitchen-accessories': 'Kitchen Items',
  'home-decoration': 'Home Decor',
  'mobile-accessories': 'Mobile Accessories',
  'sports-accessories': 'Sports',
}

function useSaved(key, initial) {
  const [value, setValue] = useState(() => JSON.parse(localStorage.getItem(key)) ?? initial)
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, setValue]
}

export default function App() {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('Loading products...')
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('all')
  const [view, setView] = useState('') // '', cart, orders
  const [cart, setCart] = useSaved('qm2-cart', {})
  const [orders, setOrders] = useState([])
  const [orderError, setOrderError] = useState('')
  const [placing, setPlacing] = useState(false)

  useEffect(() => {
    fetch('https://dummyjson.com/products?limit=0')
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products.filter((p) => CATS[p.category]).map((p) => {
          const price = Math.round(p.price * 85)
          return { ...p, price, mrp: Math.round(price / (1 - p.discountPercentage / 100)) }
        }))
        setStatus('')
      })
      .catch(() => setStatus('Could not load products. Check your internet.'))
  }, [])

  // Load my orders from the database (again every time the panel changes)
  useEffect(() => {
    supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setOrderError(error.message)
        else setOrders(data)
      })
  }, [view])

  const change = (id, by) => setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] || 0) + by) }))
  const items = products.filter((p) => cart[p.id])
  const count = items.reduce((s, p) => s + cart[p.id], 0)
  const total = items.reduce((s, p) => s + cart[p.id] * p.price, 0)
  const found = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()))

  const qtyButton = (p) => cart[p.id] ? (
    <div className="flex items-center gap-2 rounded-lg bg-green-700 px-2 py-1 font-bold text-white">
      <button onClick={() => change(p.id, -1)}>−</button>{cart[p.id]}
      <button onClick={() => change(p.id, 1)}>+</button>
    </div>
  ) : (
    <button onClick={() => change(p.id, 1)} className="rounded-lg border border-green-700 bg-green-50 px-4 py-1 font-bold text-green-700">ADD</button>
  )

  const card = (p) => (
    <div key={p.id} className="flex w-44 shrink-0 flex-col rounded-xl border border-gray-200 bg-white p-3">
      <img src={p.thumbnail} alt={p.title} loading="lazy" className="h-32 w-full object-contain" />
      <p className="w-fit rounded bg-gray-100 px-1 text-[10px] font-bold">⏱ 10 MINS</p>
      <p className="mt-1 mb-2 line-clamp-2 text-sm font-semibold">{p.title}</p>
      <div className="mt-auto flex items-center justify-between">
        <div className="text-sm"><b>₹{p.price}</b><s className="block text-xs text-gray-400">₹{p.mrp}</s></div>
        {qtyButton(p)}
      </div>
    </div>
  )

  async function placeOrder(e) {
    e.preventDefault()
    const address = new FormData(e.target).get('address')
    const list = items.map((p) => ({ id: p.id, title: p.title, qty: cart[p.id], price: p.price }))
    setPlacing(true)
    setOrderError('')

    const { data, error } = await supabase
      .from('orders')
      .insert({ items: list, address, total })
      .select()
      .single()

    setPlacing(false)
    if (error) {
      setOrderError(error.message)
      return
    }
    setOrders((old) => [data, ...old])
    setCart({})
    setView('orders')
  }

  const rows = Object.entries(CATS).filter(([key]) => cat === 'all' || cat === key)

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-4 border-b bg-white px-5 py-3">
        <button onClick={() => { setCat('all'); setSearch('') }} className="text-left">
          <b className="text-2xl"><span className="text-yellow-500">Quick</span><span className="text-green-700">Mart</span></b>
          <span className="block text-xs font-bold">Delivery in 10 minutes</span>
        </button>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder='Search "milk"' className="min-w-40 flex-1 rounded-xl border bg-gray-50 px-4 py-3" />
        <button onClick={() => setView('orders')} className="font-semibold">My Orders</button>
        <button onClick={() => setView('cart')} className="rounded-lg bg-green-700 px-4 py-2 font-bold text-white">
          🛒 {count ? `${count} items · ₹${total}` : 'My Cart'}
        </button>
      </header>

      <main className="mx-auto max-w-7xl p-4">
        {!search && cat === 'all' && !status && (
          <>
            <div className="mb-5 rounded-2xl bg-gradient-to-r from-green-700 to-green-500 p-8 text-white">
              <h1 className="text-3xl font-extrabold">Stock up on daily essentials</h1>
              <p className="mt-2">Fresh groceries and more, delivered to your door</p>
            </div>

            <div className="mb-8 grid grid-cols-4 gap-3 md:grid-cols-8">
              {Object.entries(CATS).map(([key, name]) => (
                <button key={key} onClick={() => setCat(key)} className="cursor-pointer text-center">
                  <div className="rounded-2xl bg-sky-50 p-2">
                    <img src={products.find((p) => p.category === key)?.thumbnail} alt="" className="h-20 w-full object-contain" />
                  </div>
                  <p className="mt-1 text-xs font-semibold">{name}</p>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
          {[['all', 'All'], ...Object.entries(CATS)].map(([key, name]) => (
            <button key={key} onClick={() => setCat(key)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${cat === key ? 'bg-green-700 text-white' : ''}`}>{name}</button>
          ))}
        </div>

        {status && <p className="py-10 text-center">{status}</p>}

        {search ? (
          <div className="flex flex-wrap gap-3">{found.length ? found.map(card) : <p>No products found.</p>}</div>
        ) : (
          rows.map(([key, name]) => (
            <section key={key} className="mb-8">
              <h2 className="mb-3 text-xl font-extrabold">{name}</h2>
              <div className={cat === 'all' ? 'flex gap-3 overflow-x-auto pb-3' : 'flex flex-wrap gap-3'}>
                {products.filter((p) => p.category === key).map(card)}
              </div>
            </section>
          ))
        )}
      </main>

      {view && (
        <div className="fixed inset-0 z-20 flex justify-end bg-black/50">
          <aside className="h-full w-full max-w-sm overflow-y-auto bg-white p-4">
            <div className="mb-3 flex justify-between text-xl font-bold">
              {view === 'cart' ? 'My Cart' : 'My Orders'}
              <button onClick={() => setView('')}>✕</button>
            </div>

            {orderError && <p className="mb-3 text-sm text-red-600">{orderError}</p>}

            {view === 'cart' && (items.length === 0 ? <p>Your cart is empty.</p> : (
              <>
                {items.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 border-b py-2">
                    <img src={p.thumbnail} alt="" className="h-14 w-14 object-contain" />
                    <p className="flex-1 text-sm">{p.title}<b className="block">₹{p.price}</b></p>
                    {qtyButton(p)}
                  </div>
                ))}
                <form onSubmit={placeOrder} className="mt-4 space-y-3">
                  <textarea name="address" required placeholder="Delivery address" className="w-full rounded-lg border p-3" />
                  <button disabled={placing} className="w-full rounded-lg bg-green-700 py-3 font-bold text-white">
                    {placing ? 'Placing order...' : `Place Order · ₹${total}`}
                  </button>
                </form>
              </>
            ))}

            {view === 'orders' && (orders.length === 0 ? <p>No orders yet.</p> : orders.map((o) => (
              <div key={o.id} className="mb-3 rounded-lg border p-3 text-sm">
                <b>Order #{o.id} · ₹{o.total}</b>
                <p>{o.items.map((i) => `${i.title} × ${i.qty}`).join(', ')}</p>
                <p className="text-gray-500">{o.address}</p>
                <OrderTracker key={`${o.id}-${o.status}`} orderId={o.id} initialStatus={o.status} />
              </div>
            )))}
          </aside>
        </div>
      )}
    </div>
  )
}