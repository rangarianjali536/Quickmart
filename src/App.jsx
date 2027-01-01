import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import Admin from './Admin'
import Account from './Account'
import Home from './Home'
import ProductDetails from './ProductDetails'
import { CheckoutExtras, Invoice } from './Extras'

const STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered']
const BTN = 'rounded-full bg-green-700 px-5 py-2 font-bold text-white hover:bg-green-800 disabled:opacity-50'
const BOX = 'rounded-2xl border border-gray-100 bg-white p-4 shadow-sm'
const TINTS = ['bg-green-100', 'bg-pink-100', 'bg-orange-100', 'bg-sky-100', 'bg-yellow-100']
const nice = (c) => c.replace(/-/g, ' ').replace(/\b\w/g, (x) => x.toUpperCase())

export default function App() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState('home')
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('all')
  const [sort, setSort] = useState('')
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('qm2-cart')) || {})
  const [wish, setWish] = useState([])
  const [orders, setOrders] = useState([])
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [user, setUser] = useState(null)
  const [admin, setAdmin] = useState(false)
  const [addresses, setAddresses] = useState([])
  const [saved, setSaved] = useState(null)
  const [maxPrice, setMaxPrice] = useState('')
  const [minRating, setMinRating] = useState(0)
  const [invoice, setInvoice] = useState(null)
  const [placed, setPlaced] = useState(null)

  useEffect(() => localStorage.setItem('qm2-cart', JSON.stringify(cart)), [cart])

  async function load() {
    const { data: { user: me } } = await supabase.auth.getUser()
    setUser(me)
    const [p, w, o, a, ad, st] = await Promise.all([
      supabase.from('products').select('*').eq('is_active', true).order('id'),
      supabase.from('wishlist').select('product_id'),
      supabase.from('orders').select('*').eq('user_id', me?.id).order('created_at', { ascending: false }),
      supabase.from('addresses').select('*').order('id'),
      supabase.rpc('is_admin'),
      supabase.rpc('product_stats'),
    ])
    const error = p.error || w.error || o.error || st.error
    if (error) setMsg(error.message)
    setProducts((p.data || []).map((x) => ({ ...x, ...(st.data || []).find((y) => y.product_id === x.id) })))
    setWish((w.data || []).map((x) => x.product_id))
    setOrders(o.data || [])
    setAddresses(a.data || [])
    setAdmin(ad.data === true)
    setLoading(false)
  }

  useEffect(() => {
    load()
    const live = supabase.channel('orders-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, load)
      .subscribe()
    return () => { supabase.removeChannel(live) }
  }, [])

  const go = (p) => { setPage(p); setMsg(''); setPlaced(null); window.scrollTo(0, 0) }
  const pic = (p) => p.image_url || p.thumbnail
  const change = (p, by) => setCart((c) => ({ ...c, [p.id]: Math.max(0, Math.min(p.stock, (c[p.id] || 0) + by)) }))
  const items = products.filter((p) => cart[p.id] > 0)
  const count = items.reduce((s, p) => s + cart[p.id], 0)
  const total = items.reduce((s, p) => s + cart[p.id] * p.price, 0)
  const cats = [...new Set(products.map((p) => p.category))]

  let list = products.filter((p) =>
    (cat === 'all' || p.category === cat) &&
    p.title.toLowerCase().includes(search.toLowerCase()) &&
    (page !== 'wishlist' || wish.includes(p.id)) &&
    (!maxPrice || p.price <= Number(maxPrice)) &&
    (!minRating || p.rating >= minRating))
  if (sort) list = [...list].sort((a, b) => sort === 'popular' ? b.sold - a.sold : sort === 'low' ? a.price - b.price : b.price - a.price)

  async function toggleWish(id) {
    const has = wish.includes(id)
    const { error } = has
      ? await supabase.from('wishlist').delete().eq('product_id', id)
      : await supabase.from('wishlist').insert({ product_id: id })
    if (error) return setMsg(error.message)
    setWish((w) => has ? w.filter((x) => x !== id) : [...w, id])
  }

  async function placeOrder(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    setBusy(true)
    const { data, error } = await supabase.rpc('place_order_v2', {
      cart: items.map((p) => ({ id: p.id, title: p.title, qty: cart[p.id], price: p.price })),
      p_address: f.get('address'),
      p_phone: f.get('phone'),
      p_coupon: f.get('coupon'),
      p_slot: f.get('slot'),
      p_payment: f.get('payment'),
    })
    setBusy(false)
    if (error) return setMsg(error.message)
    setCart({})
    await load()
    go('orders')
    setPlaced(data)
  }

  async function cancel(id) {
    const { error } = await supabase.rpc('cancel_order', { p_id: id })
    await load()
    setMsg(error ? error.message : `Order #${id} cancelled`)
  }

  const qty = (p) => p.stock < 1 ? <span className="text-sm text-red-600">Out of stock</span> : cart[p.id] ? (
    <div className="flex items-center gap-3 rounded-full bg-green-700 px-3 py-1 font-bold text-white">
      <button onClick={() => change(p, -1)}>−</button>{cart[p.id]}
      <button onClick={() => change(p, 1)}>+</button>
    </div>
  ) : (
    <button onClick={() => change(p, 1)} className="rounded-full bg-lime-300 px-4 py-1 font-bold text-green-900">+ Add</button>
  )

  const card = (p) => (
    <div key={p.id} className={`${BOX} relative flex flex-col transition hover:-translate-y-1 hover:shadow-lg`}>
      <button onClick={() => toggleWish(p.id)} aria-label="Wishlist" className="absolute right-3 top-2 text-2xl text-red-500">{wish.includes(p.id) ? '♥' : '♡'}</button>
      <img onClick={() => setOpen(p)} src={pic(p)} alt={p.title} loading="lazy" className="h-36 w-full cursor-pointer object-contain" />
      <p className="mt-2 mb-1 line-clamp-2 text-sm font-semibold">{p.title}</p>
      {p.reviews > 0 && <p className="text-xs text-yellow-600">★ {p.rating} ({p.reviews})</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <p><b className="text-lg text-green-800">₹{p.price}</b> <s className="text-xs text-gray-400">₹{p.mrp}</s></p>
        {qty(p)}
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 text-left text-gray-900">
      <p className="bg-green-900 py-1 text-center text-xs text-white">Fresh groceries delivered to your door</p>
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-white px-4 py-3 shadow-sm">
        <button onClick={() => { go('home'); setCat('all'); setSearch('') }} className="text-2xl font-extrabold text-green-800">Quick<span className="text-orange-500">Mart</span></button>
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage('home') }} placeholder="Search products" className="order-last w-full rounded-full border bg-gray-50 px-4 py-2 md:order-none md:w-auto md:flex-1" />
        <nav className="ml-auto flex items-center gap-3 text-sm font-semibold">
          <button onClick={() => go('wishlist')}>♡ {wish.length}</button>
          <button onClick={() => go('orders')}>My Orders</button>
          <button onClick={() => go('account')}>Account</button>
          {admin && <button onClick={() => go('admin')}>Admin</button>}
          <button onClick={() => go('cart')} className={BTN}>🛒 {count}</button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl p-4">
        {msg && <p className="mb-4 rounded-xl bg-yellow-100 p-3 text-sm font-semibold">{msg}</p>}
        {loading && <p className="py-20 text-center">Loading...</p>}

        {page === 'home' && !search && cat === 'all' && !loading && (
          <>
            <section className="mb-6 flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-green-950 to-green-700 p-8 text-white">
              <div className="flex-1">
                <h1 className="text-3xl font-extrabold md:text-5xl">Your trusted source for <span className="text-lime-300">fresh & healthy</span> food</h1>
                <button onClick={() => setCat('groceries')} className="mt-5 rounded-full bg-lime-300 px-6 py-2 font-bold text-green-950">Shop Now</button>
              </div>
              <div className="hidden w-2/5 grid-cols-2 gap-3 md:grid">
                {products.filter((p) => p.category === 'groceries').slice(0, 4).map((p) => (
                  <img key={p.id} src={pic(p)} alt={p.title} className="h-32 w-full rounded-2xl bg-white/10 object-contain" />
                ))}
              </div>
            </section>
            <h2 className="mb-3 text-xl font-extrabold">Popular Categories</h2>
            <div className="mb-8 grid grid-cols-3 gap-3 md:grid-cols-8">
              {cats.map((c, i) => (
                <button key={c} onClick={() => setCat(c)} className={`${TINTS[i % 5]} rounded-2xl p-2 text-xs font-bold`}>
                  <img src={pic(products.find((p) => p.category === c))} alt="" className="h-16 w-full object-contain" />
                  {nice(c)}
                </button>
              ))}
            </div>
          </>
        )}

        {page === 'home' && !search && cat === 'all' && !loading && <Home products={products} card={card} onShop={setCat} />}

        {(page === 'home' || page === 'wishlist') && !loading && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h2 className="mr-auto text-xl font-extrabold">{page === 'wishlist' ? 'My Wishlist' : 'Products'}</h2>
              <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-full border bg-white px-3 py-2 text-sm">
                <option value="all">All Categories</option>
                {cats.map((c) => <option key={c} value={c}>{nice(c)}</option>)}
              </select>
              <input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max ₹" className="w-28 rounded-full border bg-white px-3 py-2 text-sm" />
              <select value={minRating} onChange={(e) => setMinRating(Number(e.target.value))} className="rounded-full border bg-white px-3 py-2 text-sm">
                <option value="0">Any rating</option>
                <option value="4">4★ & above</option>
                <option value="3">3★ & above</option>
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-full border bg-white px-3 py-2 text-sm">
                <option value="">Sort by</option>
                <option value="popular">Popularity</option>
                <option value="low">Low to High</option>
                <option value="high">High to Low</option>
              </select>
            </div>
            {list.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">{list.map(card)}</div> : <p className="py-10 text-center">No products here yet.</p>}
          </>
        )}

        {page === 'cart' && (items.length === 0 ? <p className="py-20 text-center">Your cart is empty.</p> : (
          <div className="grid items-start gap-4 md:grid-cols-3">
            <div className={`${BOX} md:col-span-2`}>
              <h2 className="mb-2 text-xl font-extrabold">Your Cart ({count} items)</h2>
              {items.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-3 border-t py-3">
                  <img src={pic(p)} alt="" className="h-16 w-16 object-contain" />
                  <p className="min-w-32 flex-1 text-sm font-semibold">{p.title}<span className="block text-gray-500">₹{p.price}</span></p>
                  {qty(p)}
                  <b className="w-16 text-right">₹{p.price * cart[p.id]}</b>
                  <button onClick={() => setCart((c) => ({ ...c, [p.id]: 0 }))} aria-label="Remove">✕</button>
                </div>
              ))}
            </div>
            <form onSubmit={placeOrder} className="space-y-3 rounded-2xl bg-gray-900 p-5 text-white">
              <h2 className="text-lg font-bold">Order Summary</h2>
              <p className="flex justify-between border-b border-gray-700 pb-3 text-xl font-extrabold"><span>Total</span><span>₹{total}</span></p>
              {addresses.map((a) => (
                <button type="button" key={a.id} onClick={() => setSaved(a)} className="block w-full rounded-lg border border-gray-700 p-2 text-left text-xs">📍 {a.full_address}</button>
              ))}
              <input key={`p${saved?.id}`} defaultValue={saved?.phone} name="phone" required pattern="[0-9]{10}" placeholder="10 digit phone number" className="w-full rounded-lg bg-white p-3 text-gray-900" />
              <textarea key={`a${saved?.id}`} defaultValue={saved?.full_address} name="address" required placeholder="Delivery address" className="w-full rounded-lg bg-white p-3 text-gray-900" />
              <CheckoutExtras total={total} />
              <button disabled={busy} className="w-full rounded-full bg-yellow-300 py-3 font-bold text-gray-900">{busy ? 'Placing order...' : 'Place Order'}</button>
            </form>
          </div>
        ))}

        {page === 'account' && user && <Account user={user} addresses={addresses} reload={load} go={go} />}
        {page === 'admin' && admin && <Admin onChange={load} />}

        {page === 'orders' && placed && (
          <div className="mb-4 rounded-2xl bg-green-100 p-5 text-center">
            <h2 className="text-xl font-extrabold text-green-800">Order confirmed ✅</h2>
            <p>Your order ID is #{placed}. You can track it below.</p>
          </div>
        )}

        {page === 'orders' && (orders.length === 0 ? <p className="py-20 text-center">No orders yet.</p> : orders.map((o) => (
          <div key={o.id} className={`${BOX} mb-4 text-sm`}>
            <p className="flex justify-between text-base font-bold"><span>Order #{o.id}</span><span>₹{o.total}</span></p>
            <p>{o.items.map((i) => `${i.title} × ${i.qty}`).join(', ')}</p>
            <p className="text-gray-500">{o.address}</p>
            <p className="text-gray-500">{new Date(o.created_at).toLocaleString('en-IN')}{o.delivery_slot && `, Slot: ${o.delivery_slot}`}{o.payment_method && `, ${o.payment_method}`}</p>
            {o.discount > 0 && <p className="text-green-700">{o.coupon}: saved ₹{o.discount}</p>}
            <button onClick={() => setInvoice(o)} className="mt-2 mr-4 font-bold text-green-700">View invoice</button>
            {o.status === 'Cancelled' ? <p className="mt-2 font-bold text-red-600">Cancelled</p> : (
              <div className="mt-3 flex gap-1">
                {STEPS.map((s, i) => (
                  <div key={s} className={`flex-1 border-t-4 pt-1 text-[10px] font-bold md:text-xs ${i <= STEPS.indexOf(o.status) ? 'border-green-600 text-green-700' : 'border-gray-200 text-gray-400'}`}>{s}</div>
                ))}
              </div>
            )}
            {['Pending', 'Confirmed'].includes(o.status) && <button onClick={() => cancel(o.id)} className="mt-3 font-bold text-red-600">Cancel order</button>}
          </div>
        )))}
      </main>

      <footer className="mt-10 bg-gray-900 p-8 pb-24 text-center text-sm text-gray-300">
        <div className="mb-3 flex flex-wrap justify-center gap-5">
          {[['home', 'Shop'], ['wishlist', 'Wishlist'], ['cart', 'Cart'], ['orders', 'My Orders'], ['account', 'Account']].map(([key, name]) => (
            <button key={key} onClick={() => { go(key); setCat('all') }}>{name}</button>
          ))}
        </div>
        QuickMart · Smart Grocery Store
      </footer>

      {invoice && <Invoice order={invoice} close={() => setInvoice(null)} />}

      {open && (
        <ProductDetails key={open.id} p={products.find((x) => x.id === open.id) || open} card={card} qty={qty} reload={load} close={() => setOpen(null)}
          related={products.filter((x) => x.category === open.category && x.id !== open.id).slice(0, 5)} />
      )}
    </div>
  )
}