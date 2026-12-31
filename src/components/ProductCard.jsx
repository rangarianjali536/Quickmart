export default function ProductCard({ p, qty, change, children }) {
  return (
    <article className="flex flex-col rounded-xl border border-gray-200 bg-white p-3 transition hover:shadow-lg">
      <span className="self-start rounded bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
        {Math.round((1 - p.price / p.mrp) * 100)}% OFF
      </span>
      <div className="flex h-32 items-center justify-center">{children}</div>
      <p className="w-fit rounded bg-gray-100 px-1.5 text-[11px] font-bold">⏱ 10 MINS</p>
      <h4 className="mt-1 font-semibold">{p.name}</h4>
      <p className="text-sm text-gray-500">{p.unit}</p>

      <div className="mt-auto flex items-center justify-between pt-3">
        <div>
          <b>₹{p.price}</b>
          <s className="block text-xs text-gray-400">₹{p.mrp}</s>
        </div>

        {qty ? (
          <div className="flex items-center gap-3 rounded-lg bg-green-700 px-2 py-1.5 font-bold text-white">
            <button className="cursor-pointer px-1" onClick={() => change(p.id, -1)}>−</button>
            {qty}
            <button className="cursor-pointer px-1" onClick={() => change(p.id, 1)}>+</button>
          </div>
        ) : (
          <button
            className="cursor-pointer rounded-lg border border-green-700 bg-green-50 px-5 py-1.5 font-bold text-green-700"
            onClick={() => change(p.id, 1)}
          >
            ADD
          </button>
        )}
      </div>
    </article>
  )
}