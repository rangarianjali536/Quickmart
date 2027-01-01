import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

export default function ProductDetails({ p, related, card, qty, reload, close }) {
  const [reviews, setReviews] = useState([])
  const [msg, setMsg] = useState('')

  async function load() {
    const { data, error } = await supabase.from('reviews').select('*').eq('product_id', p.id).order('created_at', { ascending: false })
    if (error) setMsg(error.message)
    setReviews(data || [])
  }
  useEffect(() => { load() }, [p.id])

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const { error } = await supabase.from('reviews').upsert({ product_id: p.id, rating: Number(f.get('rating')), comment: f.get('comment') })
    setMsg(error ? (error.code === '42501' ? 'Order this product first, then review it.' : error.message) : 'Review saved ✅')
    if (!error) { load(); reload() }
  }

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-gray-50 p-4">
      <div className="mx-auto max-w-5xl pb-16">
        <button onClick={close} className="mb-3 font-bold text-green-700">← Back</button>
        <div className="grid gap-5 rounded-3xl bg-white p-5 md:grid-cols-2">
          <img src={p.image_url || p.thumbnail} alt={p.title} className="h-72 w-full object-contain" />
          <div>
            <h2 className="text-2xl font-extrabold">{p.title}</h2>
            <p className="text-yellow-600">{p.reviews ? `★ ${p.rating} (${p.reviews} reviews)` : 'No ratings yet'}</p>
            <p className="my-2 text-2xl"><b>₹{p.price}</b> <s className="text-sm text-gray-400">₹{p.mrp}</s></p>
            <p className="text-sm">{p.stock > 0 ? `In stock: ${p.stock}` : 'Out of stock'}</p>
            <p className="my-3 text-sm text-gray-600">{p.description || 'No description added yet.'}</p>
            <div className="w-fit">{qty(p)}</div>
          </div>
        </div>
        <h3 className="mt-6 mb-2 text-lg font-bold">Reviews</h3>
        <form onSubmit={submit} className="flex flex-wrap gap-2">
          <select name="rating" className="rounded-lg border bg-white p-2">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
          <input name="comment" maxLength="500" placeholder="Write your review" className="min-w-40 flex-1 rounded-lg border bg-white p-2" />
          <button className="rounded-lg bg-green-700 px-4 font-bold text-white">Submit</button>
        </form>
        {msg && <p className="mt-2 text-sm font-semibold">{msg}</p>}
        {reviews.map((r, i) => <p key={i} className="mt-2 rounded-lg bg-white p-3 text-sm"><b className="text-yellow-600">{'★'.repeat(r.rating)}</b> {r.comment}</p>)}
        <h3 className="mt-6 mb-2 text-lg font-bold">Related Products</h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{related.map(card)}</div>
      </div>
    </div>
  )
}