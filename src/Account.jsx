import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const INPUT = 'w-full rounded-lg border p-3'
const BUTTON = 'rounded-full bg-green-700 px-6 py-2 font-bold text-white'

export default function Account({ user, addresses, reload }) {
  const [profile, setProfile] = useState(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle()
      .then(({ data, error }) => { if (error) setMsg(error.message); setProfile(data || {}) })
  }, [user.id])

  async function saveProfile(e) {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update(Object.fromEntries(new FormData(e.target))).eq('id', user.id)
    setMsg(error ? error.message : 'Profile saved ✅')
  }

  async function addAddress(e) {
    e.preventDefault()
    const form = e.target
    const { error } = await supabase.from('addresses').insert(Object.fromEntries(new FormData(form)))
    setMsg(error ? error.message : 'Address saved ✅')
    if (!error) { form.reset(); reload() }
  }

  async function remove(id) {
    const { error } = await supabase.from('addresses').delete().eq('id', id)
    setMsg(error ? error.message : 'Address removed')
    reload()
  }

  if (!profile) return <p className="py-10 text-center">Loading...</p>

  return (
    <div className="mx-auto max-w-lg space-y-4">
      {msg && <p className="rounded-xl bg-yellow-100 p-3 text-sm">{msg}</p>}
      <form onSubmit={saveProfile} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-xl font-extrabold">My Profile</h2>
        <p className="text-sm text-gray-500">{user.email}</p>
        <input name="full_name" placeholder="Full name" defaultValue={profile.full_name || ''} className={INPUT} />
        <input name="phone" placeholder="Phone" pattern="[0-9]{10}" defaultValue={profile.phone || ''} className={INPUT} />
        <button className={BUTTON}>Save</button>
      </form>
      <form onSubmit={addAddress} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-bold">Saved Addresses</h3>
        {addresses.length === 0 && <p className="text-sm">No saved address yet.</p>}
        {addresses.map((a) => (
          <p key={a.id} className="flex justify-between gap-2 border-b pb-2 text-sm">{a.full_address} · {a.phone}<button type="button" onClick={() => remove(a.id)} className="text-red-600">Delete</button></p>
        ))}
        <textarea name="full_address" required placeholder="New address" className={INPUT} />
        <input name="phone" required pattern="[0-9]{10}" placeholder="10 digit phone" className={INPUT} />
        <button className={BUTTON}>Add Address</button>
      </form>
    </div>
  )
}
