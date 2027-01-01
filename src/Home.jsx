const off = (p) => (p.mrp > p.price ? 1 - p.price / p.mrp : 0)

export default function Home({ products, card, onShop }) {
  const deals = [...products].sort((a, b) => off(b) - off(a))
  const sections = [
    ["⚡ Today's Flash Deals", deals.slice(0, 5)],
    ['Featured Products', products.filter((p) => p.is_featured).slice(0, 5)],
    ['Best Sellers', products.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 5)],
    ['New Arrivals', [...products].sort((a, b) => b.id - a.id).slice(0, 5)],
    ['Special Discounts', deals.slice(5, 10)],
  ]
  return (
    <>
      {sections.map(([title, list]) => list.length > 0 && (
        <section key={title} className="mb-8">
          <h2 className="mb-3 text-xl font-extrabold">{title}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{list.map(card)}</div>
        </section>
      ))}
      <button onClick={() => onShop('groceries')} className="mb-8 w-full rounded-3xl bg-orange-500 p-8 text-left text-white">
        <b className="text-2xl">Fresh grocery picks</b><span className="block">Shop groceries →</span>
      </button>
      <section className="mb-8 grid gap-3 md:grid-cols-3">
        {[['💵 Cash on Delivery', 'Pay when your order arrives'], ['📦 Order Tracking', 'See every status of your order'], ['🔒 Secure Account', 'Your orders are visible to you']].map(([title, text]) => (
          <div key={title} className="rounded-2xl bg-white p-5 shadow-sm"><b>{title}</b><p className="text-sm text-gray-500">{text}</p></div>
        ))}
      </section>
    </>
  )
}