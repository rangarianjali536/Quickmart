import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const STATUS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
const BOX = 'rounded-2xl bg-white p-4 shadow-sm'
const INPUT = 'w-full rounded-lg border p-2'

export default function Admin({ onChange }) {
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [edit, setEdit] = useState(null)
  const [msg, setMsg] = useState('')

  async function load() {
    const [p, o] = await Promise.all([
      supabase.from('products').select('*').order('id', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
    ])
    if (p.error || o.error) setMsg((p.error || o.error).message)
    setProducts(p.data || [])
    setOrders(o.data || [])
  }
  useEffect(() => { load() }, [])

  async function done(error, text) {
    setMsg(error ? error.message : text)
    await load()
    onChange()
  }

  async function save(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const row = {
      title: f.get('title'), category: f.get('category'), description: f.get('description'),
      price: Number(f.get('price')), mrp: Number(f.get('mrp')), stock: Number(f.get('stock')),
    }
    const file = f.get('image')
    if (file?.size) {
      const path = `${Date.now()}-${file.name.replace(/[^\w.]/g, '_')}`
      const up = await supabase.storage.from('product-images').upload(path, file)
      if (up.error) return setMsg(up.error.message)
      row.thumbnail = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
    } else if (!edit.id) return setMsg('Please choose a product image')
    const { error } = edit.id
      ? await supabase.from('products').update(row).eq('id', edit.id)
      : await supabase.from('products').insert(row)
    if (!error) setEdit(null)
    done(error, 'Product saved ✅')
  }

  async function remove(p) {
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    done(error, 'Product deleted')
  }

  async function setStatus(id, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id)
    done(error, `Order #${id}: ${status}`)
  }

  const revenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0)

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-extrabold">Admin Dashboard</h2>
      {msg && <p className="rounded-xl bg-yellow-100 p-3 text-sm">{msg}</p>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Total Revenue', `₹${revenue}`], ['Total Orders', orders.length], ['Products', products.length], ['Pending Orders', orders.filter((o) => o.status === 'Pending').length]].map(([name, value]) => (
          <div key={name} className="rounded-2xl bg-green-700 p-4 text-white"><p className="text-sm">{name}</p><b className="text-2xl">{value}</b></div>
        ))}
      </div>

      <div className={BOX}>
        <h3 className="mb-2 font-bold">Orders</h3>
        {orders.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center gap-2 border-t py-2 text-sm">
            <p className="min-w-40 flex-1"><b>#{o.id} · ₹{o.total}</b><span className="block">{o.items.map((i) => `${i.title} × ${i.qty}`).join(', ')}</span><span className="block text-gray-500">{o.address} {o.phone}</span></p>
            <select value={o.status} disabled={o.status === 'Cancelled'} onChange={(e) => setStatus(o.id, e.target.value)} className="rounded-lg border p-2">
              {STATUS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        ))}
      </div>

      <div className={BOX}>
        <div className="mb-2 flex justify-between"><h3 className="font-bold">Products</h3><button onClick={() => setEdit({})} className="rounded-full bg-green-700 px-4 py-1 font-bold text-white">+ Add Product</button></div>
        {edit && (
          <form key={edit.id || 'new'} onSubmit={save} className="mb-4 grid gap-2 rounded-xl bg-gray-100 p-3 md:grid-cols-2">
            {[['title', 'Name'], ['category', 'Category'], ['price', 'Price'], ['mrp', 'MRP'], ['stock', 'Stock']].map(([key, label]) => (
              <input key={key} name={key} required placeholder={label} defaultValue={edit[key] ?? ''} type={['price', 'mrp', 'stock'].includes(key) ? 'number' : 'text'} min="0" className={INPUT} />
            ))}
            <input name="image" type="file" accept="image/*" className={INPUT} />
            <textarea name="description" placeholder="Description" defaultValue={edit.description || ''} className={`${INPUT} md:col-span-2`} />
            <button className="rounded-lg bg-green-700 py-2 font-bold text-white">Save</button>
            <button type="button" onClick={() => setEdit(null)} className="rounded-lg border py-2">Close</button>
          </form>
        )}
        {products.map((p) => (
          <div key={p.id} className="flex items-center gap-3 border-t py-2 text-sm">
            <img src={p.thumbnail} alt="" className="h-10 w-10 object-contain" />
            <p className="flex-1">{p.title}<span className="block text-gray-500">₹{p.price} · Stock {p.stock}</span></p>
            <button onClick={() => { setEdit(p); window.scrollTo(0, 0) }} className="font-bold text-blue-600">Edit</button>
            <button onClick={() => remove(p)} className="font-bold text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  )
}
