import { useEffect, useState } from "react";
import { api } from "../../api";
import { fmtDate } from "../../utils/dates";

export default function MyLabResults() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/portal/lab-reports").then((d) => setItems(d.items)).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">My lab results</h1>
      <p className="max-w-xl text-sm text-slate-600">
        Results appear here once the laboratory has finished them. Your doctor can explain what they mean for you.
      </p>

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      {!items && !error && <p className="text-slate-500">Loading…</p>}
      {items && items.length === 0 && (
        <div className="card p-6 text-sm text-slate-600">You have no completed lab results yet.</div>
      )}

      {items && items.map((r) => (
        <article key={r._id} className="card space-y-3 p-5">
          <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="text-lg font-extrabold">{r.testName}</h2>
            <span className="text-sm text-slate-600">
              {fmtDate(r.resultDate || r.requestedDate)} · requested by {r.doctor?.name}
            </span>
          </header>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Result</div>
            <p className="mt-0.5 whitespace-pre-line text-sm">{r.result || "The result hasn't been entered yet."}</p>
          </div>
          {r.notes && (
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Remarks</div>
              <p className="mt-0.5 whitespace-pre-line text-sm">{r.notes}</p>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
