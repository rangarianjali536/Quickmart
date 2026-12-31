import { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

const STEPS = ["Placed", "Packed", "Out for Delivery", "Delivered"];

export default function OrderTracker({ orderId, initialStatus }) {
  const [status, setStatus] = useState(initialStatus);

  useEffect(() => {
    // Listen for changes to this order only
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
        (payload) => setStatus(payload.new.status)
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [orderId]);

  const current = STEPS.indexOf(status);

  return (
    <div className="flex gap-2 mt-3">
      {STEPS.map((step, i) => (
        <div key={step} className="flex-1 text-center text-xs">
          <div className={`h-1.5 rounded mb-1 ${i <= current ? "bg-leaf" : "bg-gray-200"}`} />
          {step}
        </div>
      ))}
    </div>
  );
}