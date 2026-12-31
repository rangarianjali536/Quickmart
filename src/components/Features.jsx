export default function Features() {
  const list = [
    ['🚚', 'Fast Delivery', 'Saman jaldi ghar par'],
    ['🥦', 'Fresh Products', 'Taaza fruits aur sabzi'],
    ['💰', 'Best Price', 'Sahi daam, zyada bachat'],
  ]

  return (
    <section className="mx-auto my-8 max-w-6xl px-4">
      <h3 className="mb-4 text-center text-2xl font-extrabold">Why QuickMart?</h3>

      <div className="grid gap-4 sm:grid-cols-3">
        {list.map(([icon, title, text]) => (
          <div key={title} className="rounded-2xl bg-white p-6 text-center shadow">
            <div className="text-4xl">{icon}</div>
            <b>{title}</b>
            <p className="text-sm text-gray-500">{text}</p>
          </div>
        ))}
      </div>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-5 right-5 rounded-full bg-green-700 px-4 py-3 font-bold text-white shadow-lg"
      >
        ↑ Top
      </button>
    </section>
  )
}