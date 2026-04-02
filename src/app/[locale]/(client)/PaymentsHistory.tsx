"use client";

import { useEffect, useState } from "react";

type PaymentItem = {
  id: string;
  bookingRef: string | null;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: string;
};

export function PaymentsHistory() {
  const [items, setItems] = useState<PaymentItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/payments")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setItems(json?.items ?? []))
      .catch(() => setError("Unable to load payments."));
  }, []);

  return (
    <div className="mt-10 rounded-2xl border border-foreground/10 p-5">
      <h2 className="text-lg font-semibold tracking-tight">Payments history</h2>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      <div className="mt-4 overflow-x-auto rounded-xl ring-1 ring-foreground/10">
        <table className="w-full text-sm">
          <thead className="bg-foreground/5 text-left text-foreground/70">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Booking</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-foreground/10">
                <td className="px-4 py-3">{item.createdAt.slice(0, 10)}</td>
                <td className="px-4 py-3">{item.bookingRef ?? "-"}</td>
                <td className="px-4 py-3">
                  {(item.amountCents / 100).toFixed(2)} {item.currency}
                </td>
                <td className="px-4 py-3">{item.status}</td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td className="px-4 py-3 text-foreground/70" colSpan={4}>
                  No payments yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

