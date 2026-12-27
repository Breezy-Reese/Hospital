import { useCallback, useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Download } from "lucide-react";
import { api } from "../api";
import { kes } from "../utils/money";
import { localDateStr } from "../utils/dates";
import { downloadCsv } from "../utils/csv";

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDateStr(d);
};

// The API only returns days that have data; fill the gaps so charts show every day in the range.
function fillDays(from, to, rows, key) {
  const map = Object.fromEntries(rows.map((r) => [r.date, r[key]]));
  const out = [];
  const d = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (d <= end) {
    const k = localDateStr(d);
    out.push({ day: k.slice(5), value: map[k] || 0 });
    d.setDate(d.getDate() + 1);
  }
  return out;
}

const METHOD = { cash: "Cash", mpesa: "M-Pesa", card: "Card", insurance: "Insurance" };
const PRESETS = [["Last 7 days", 6], ["Last 30 days", 29], ["Last 90 days", 89]];

function Card({ label, value, sub }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-extrabold">{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

function Bars({ rows, format = (v) => v, empty }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="mt-3 text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-3 text-sm">
          <span className="w-32 shrink-0 truncate text-slate-600">{r.label}</span>
          <div className="h-3 flex-1 rounded-full bg-slate-200">
            <div className="h-3 rounded-full bg-gradient-to-r from-violet-600 to-indigo-500" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <span className="w-24 text-right font-bold">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Reports() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(localDateStr());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api(`/reports?from=${from}&to=${to}`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  async function exportPayments() {
    setExporting(true);
    setError("");
    try {
      const { items } = await api(`/reports/payments?from=${from}&to=${to}`);
      downloadCsv(`payments_${from}_to_${to}.csv`, [
        ["Date", "Invoice", "Patient", "Method", "Reference", "Amount (KES)"],
        ...items.map((p) => [localDateStr(new Date(p.date)), p.invoiceNumber, p.patient, METHOD[p.method] || p.method, p.reference, p.amount]),
      ]);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  }

  const a = data?.appointments;
  const completionRate = a && a.total ? Math.round((a.byStatus.completed / a.total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="mr-auto text-2xl font-extrabold">Reports</h1>
        {PRESETS.map(([label, n]) => (
          <button key={label} className="btn-ghost" onClick={() => { setFrom(daysAgo(n)); setTo(localDateStr()); }}>{label}</button>
        ))}
        <label className="text-xs font-semibold text-slate-300">From
          <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)}
            className="mt-1 block rounded-lg border border-white/10 bg-ink-800 px-3 py-2 text-sm text-white outline-none focus:border-violet-400" />
        </label>
        <label className="text-xs font-semibold text-slate-300">To
          <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)}
            className="mt-1 block rounded-lg border border-white/10 bg-ink-800 px-3 py-2 text-sm text-white outline-none focus:border-violet-400" />
        </label>
      </div>

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      {loading && !data && <p className="text-slate-300">Loading…</p>}

      {data && (
        <div className={loading ? "space-y-4 opacity-60" : "space-y-4"}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card label="New patients" value={data.newPatients} />
            <Card label="Appointments" value={a.total} sub={`${completionRate}% completed · ${a.byStatus.cancelled} cancelled`} />
            <Card label="Money collected" value={kes(data.revenue.collected)} sub={`${kes(data.revenue.billed)} billed in this period`} />
            <Card label="Outstanding right now" value={kes(data.revenue.outstandingNow)} sub="Unpaid and part-paid invoices" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="card-title">Appointments per day</h2>
              <div className="mt-3 h-52">
                <ResponsiveContainer>
                  <BarChart data={fillDays(data.range.from, data.range.to, a.perDay, "count")} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid stroke="#cbd5e1" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} minTickGap={16} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="value" name="Appointments" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card p-5">
              <div className="flex items-center">
                <h2 className="card-title">Money collected per day</h2>
                <button className="btn-ghost ml-auto" onClick={exportPayments} disabled={exporting}>
                  <Download className="h-4 w-4" /> {exporting ? "Preparing…" : "Download payments (CSV)"}
                </button>
              </div>
              <div className="mt-3 h-52">
                <ResponsiveContainer>
                  <AreaChart data={fillDays(data.range.from, data.range.to, data.revenue.perDay, "amount")} margin={{ left: -10, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#cbd5e1" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} minTickGap={16} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v) => kes(v)} />
                    <Area type="monotone" dataKey="value" name="Collected" stroke="#0ea5e9" strokeWidth={2.5} fill="url(#rev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="card-title">Appointments by department</h2>
              <Bars rows={a.byDepartment.map((d) => ({ label: d.department, value: d.count }))} empty="No appointments in this period." />
            </section>
            <section className="card p-5">
              <h2 className="card-title">Money collected by payment method</h2>
              <Bars rows={data.revenue.byMethod.map((m) => ({ label: METHOD[m.method] || m.method, value: m.amount }))}
                format={kes} empty="No payments in this period." />
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
