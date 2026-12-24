import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { api } from "../../api";
import { fmtDate } from "../../utils/dates";

function Field({ label, children }) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</div>
      <p className="mt-0.5 whitespace-pre-line text-sm">{children}</p>
    </div>
  );
}

export default function MyRecords() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/portal/records").then((d) => setItems(d.items)).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">My medical records</h1>
      <p className="max-w-xl text-sm text-slate-600">
        A summary of each visit, written by your doctor. Only you and the clinical staff treating you can see this page.
      </p>

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      {!items && !error && <p className="text-slate-500">Loading…</p>}
      {items && items.length === 0 && (
        <div className="card p-6 text-sm text-slate-600">
          No visit records yet. After a doctor has seen you, the summary will appear here.
        </div>
      )}

      {items && items.map((r) => (
        <article key={r._id} className="card space-y-4 p-5">
          <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="text-lg font-extrabold">{r.diagnosis.split("\n")[0]}</h2>
            <span className="text-sm text-slate-600">{fmtDate(r.date)} · {r.doctor?.name}</span>
          </header>
          {r.complaint && <Field label="Reason for visit">{r.complaint}</Field>}
          {r.diagnosis.includes("\n") && <Field label="Diagnosis">{r.diagnosis}</Field>}
          {r.treatment && <Field label="Treatment and notes">{r.treatment}</Field>}
          {r.prescription && <Field label="Prescription">{r.prescription}</Field>}
          {r.followUp && (
            <div className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800">
              <CalendarClock className="h-4 w-4" /> Follow-up: {fmtDate(r.followUp)}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
