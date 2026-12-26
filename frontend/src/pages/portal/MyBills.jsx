import { useEffect, useState } from "react";
import { api } from "../../api";
import { StatusBadge } from "../../components/Badge";
import { fmtDate } from "../../utils/dates";
import { kes } from "../../utils/money";

export default function MyBills() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/portal/invoices").then((d) => setItems(d.items)).catch((e) => setError(e.message));
  }, []);

  const owing = (items || []).reduce((s, i) => s + (i.balance || 0), 0);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">My bills</h1>
      <p className="max-w-xl text-sm text-slate-600">
        Your invoices and payments. Payments are recorded by the hospital's billing desk, so a payment can take a
        little while to show here.
      </p>

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      {!items && !error && <p className="text-slate-500">Loading…</p>}

      {items && items.length > 0 && (
        <div className="card flex items-center justify-between p-5">
          <span className="font-semibold text-slate-600">Total balance due</span>
          <span className={`text-2xl font-extrabold ${owing > 0 ? "text-rose-700" : "text-emerald-700"}`}>{kes(owing)}</span>
        </div>
      )}
      {items && items.length === 0 && <div className="card p-6 text-sm text-slate-600">You have no bills.</div>}

      {items && items.map((inv) => (
        <article key={inv._id} className="card space-y-4 p-5">
          <header className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h2 className="text-lg font-extrabold">{inv.invoiceNumber}</h2>
            <span className="text-sm text-slate-600">{fmtDate(inv.createdAt)}{inv.dueDate ? ` · due ${fmtDate(inv.dueDate)}` : ""}</span>
            <span className="ml-auto"><StatusBadge status={inv.status} /></span>
          </header>

          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500"><tr><th className="py-1">Item</th><th className="text-right">Qty</th><th className="text-right">Amount</th></tr></thead>
            <tbody>
              {inv.items.map((i, n) => (
                <tr key={n} className="border-t border-slate-200">
                  <td className="py-2">{i.description}</td><td className="text-right">{i.quantity}</td>
                  <td className="text-right">{kes(i.quantity * i.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            {inv.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>- {kes(inv.discount)}</span></div>}
            <div className="flex justify-between font-bold"><span>Total</span><span>{kes(inv.total)}</span></div>
            <div className="flex justify-between"><span>Paid</span><span>{kes(inv.paid)}</span></div>
            <div className="flex justify-between text-base font-extrabold"><span>Balance</span><span>{kes(inv.balance)}</span></div>
          </div>

          {inv.payments.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Payments received</div>
              <ul className="mt-1 divide-y divide-slate-200 text-sm">
                {inv.payments.map((p) => (
                  <li key={p._id} className="flex flex-wrap gap-x-4 py-1.5">
                    <span className="w-28">{fmtDate(p.date)}</span>
                    <span className="capitalize">{p.method}{p.reference ? ` · ${p.reference}` : ""}</span>
                    <span className="ml-auto font-semibold">{kes(p.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
