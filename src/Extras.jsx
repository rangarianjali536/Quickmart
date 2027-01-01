import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from './supabaseClient'

const FIELD = 'w-full rounded-lg bg-white p-3 text-sm text-gray-900'
const day = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function MapView({ lat, lng }) {
  const box = [lng - 0.005, lat - 0.005, lng + 0.005, lat + 0.005].join(',')
  return <iframe title="Delivery location" className="h-48 w-full rounded-lg border-0" src={`https://www.openstreetmap.org/export/embed.html?bbox=${box}&layer=mapnik&marker=${lat},${lng}`} />
}

export function CheckoutExtras({ total }) {
  const [typed, setTyped] = useState('')
  const [code, setCode] = useState('')
  const [discount, setDiscount] = useState(0)
  const [note, setNote] = useState('')
  const [spot, setSpot] = useState(null)
  const [locNote, setLocNote] = useState('')
  const [payment, setPayment] = useState('Cash on Delivery')
  const slots = [`${day(1)}, 9 AM - 12 PM`, `${day(1)}, 4 PM - 7 PM`, `${day(2)}, 9 AM - 12 PM`]

  useEffect(() => {
    let active = true
    setDiscount(0)
    setNote('')
    if (!code) return
    supabase.rpc('coupon_discount', { p_code: code, p_amount: total }).then(({ data, error }) => {
      if (!active) return
      if (error) return setNote(error.message)
      setDiscount(Number(data))
      setNote(Number(data) > 0 ? `${code} applied` : 'Coupon is not valid for this cart')
    })
    return () => { active = false }
  }, [code, total])

  function locate(e) {
    const address = e.target.form.elements.address
    setLocNote('Finding your location...')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const lat = Number(coords.latitude.toFixed(5))
        const lng = Number(coords.longitude.toFixed(5))
        address.value = `${address.value.split('\nLocation:')[0]}\nLocation: ${lat},${lng}`
        setSpot({ lat, lng })
        setLocNote('Location added to your address')
      },
      () => setLocNote('Could not get location. Please allow location access.'),
    )
  }

  return (
    <>
      <button type="button" onClick={locate} className="w-full rounded-lg border border-gray-600 p-3 text-sm font-bold">📍 Use my location</button>
      {locNote && <p className="text-sm text-yellow-300">{locNote}</p>}
      {spot && <MapView {...spot} />}
      <div className="flex gap-2">
        <input value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())} placeholder="Coupon: SAVE10 or FLAT50" className={FIELD} />
        <button type="button" onClick={() => setCode(typed.trim())} className="rounded-lg bg-lime-300 px-4 font-bold text-gray-900">Apply</button>
      </div>
      <input type="hidden" name="coupon" value={discount > 0 ? code : ''} />
      {note && <p className="text-sm text-yellow-300">{note}</p>}
      {discount > 0 && <p className="flex justify-between font-bold"><span>To pay (saved ₹{discount})</span><span>₹{total - discount}</span></p>}
      <select name="slot" required defaultValue="" className={FIELD}>
        <option value="" disabled>Choose delivery time slot</option>
        {slots.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select name="payment" value={payment} onChange={(e) => setPayment(e.target.value)} className={FIELD}>
        <option>Cash on Delivery</option>
        <option>UPI (Demo)</option>
        <option>Paytm (Demo)</option>
        <option>Card on Delivery</option>
      </select>
      {payment.includes('Demo') && (
        <>
          <input key={payment} required pattern="[A-Za-z0-9._\-]{2,}@[A-Za-z]{2,}" title="Example: name@upi" placeholder="Enter UPI ID (example: name@upi)" className={FIELD} />
          <p className="text-sm text-yellow-300">Demo payment only. No money will be taken. Never enter your UPI PIN.</p>
        </>
      )}
    </>
  )
}

export function Invoice({ order, close }) {
  const discount = Number(order.discount || 0)
  const found = order.address.match(/Location: (-?[\d.]+),(-?[\d.]+)/)
  return createPortal(
    <div id="invoice" className="fixed inset-0 z-50 overflow-y-auto bg-white p-6 text-sm text-gray-900">
      <style>{'@media print { #root { display: none } #invoice { position: static } #invoice button, #invoice iframe { display: none } }'}</style>
      <div className="mx-auto max-w-xl">
        <h2 className="text-2xl font-extrabold">QuickMart Invoice</h2>
        <p>Order #{order.id}, {new Date(order.created_at).toLocaleDateString('en-IN')}</p>
        <p className="mt-2 whitespace-pre-line">{order.address}<br />{order.phone}</p>
        {found && <MapView lat={Number(found[1])} lng={Number(found[2])} />}
        <table className="my-4 w-full text-left">
          <thead><tr className="border-b"><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
          <tbody>
            {order.items.map((i, n) => (
              <tr key={n} className="border-b"><td className="py-1">{i.title}</td><td>{i.qty}</td><td>₹{i.price}</td><td>₹{i.price * i.qty}</td></tr>
            ))}
          </tbody>
        </table>
        {discount > 0 && <p>Discount ({order.coupon}): - ₹{discount}</p>}
        <p className="text-lg font-bold">Total: ₹{order.total}</p>
        <p>Payment: {order.payment_method || 'Cash on Delivery'}</p>
        {order.delivery_slot && <p>Delivery slot: {order.delivery_slot}</p>}
        <p>Status: {order.status}</p>
        <div className="mt-4 flex gap-4">
          <button onClick={() => window.print()} className="rounded-full bg-green-700 px-5 py-2 font-bold text-white">Print / Save PDF</button>
          <button onClick={close} className="font-bold text-green-700">Close</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}