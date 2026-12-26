import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Eye, Pencil, Printer, X, Trash2 } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { StatusBadge } from "../components/Badge";
import { fmtDate } from "../utils/dates";
import { kes } from "../utils/money";
import { printInvoice } from "../utils/printInvoice";

const METHODS = [
  ["cash", "Cash"], ["mpesa", "M-Pesa"], ["card", "Card"], ["insurance", "Insurance"],
];

function Modal({ title, onClose, wide, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`card max-h-[92vh] w-full overflow-y-auto p-6 ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-200" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Err({ children }) {
  return children ? <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{children}</p> : null;
}

/* ---------- create / edit ---------- */

function InvoiceForm({ invoice, onClose, onSaved }) {
  const editing = Boolean(invoice);
  const [patients, setPatients] = useState([]);
  const [patient, setPatient] = useState(invoice?.patient?._id || "");
  const [items, setItems] = useState(
    invoice ? invoice.items.map((i) => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice }))
            : [{ description: "", quantity: 1, unitPrice: "" }]
  );
  const [discount, setDiscount] = useState(invoice?.discount || "");
  const [dueDate, setDueDate] = useState(invoice?.dueDate ? invoice.dueDate.slice(0, 10) : "");
  const [notes, setNotes] = useState(invoice?.notes || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) api("/patients?limit=500").then((d) => setPatients(d.items)).catch((e) => setError(e.message));
  }, [editing]);

  const setItem = (i, k, v) => setItems((rows) => rows.map((r, n) => (n === i ? { ...r, [k]: v } : r)));
  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = {
        patient, discount: Number(discount) || 0, dueDate: dueDate || undefined, notes,
        items: items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) })),
      };
      const saved = editing
        ? await api(`/invoices/${invoice._id}`, { method: "PUT", body })
        : await api("/invoices", { method: "POST", body });
      onSaved(saved);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? `Edit ${invoice.invoiceNumber}` : "New invoice"} onClose={onClose} wide>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm font-semibold">
          Patient <span className="text-pink-600">*</span>
          {editing ? (
            <div className="input mt-1 bg-slate-100">{invoice.patient?.name}</div>
          ) : (
            <select className="input mt-1" value={patient} onChange={(e) => setPatient(e.target.value)} required>
              <option value="">Select a patient…</option>
              {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          )}
        </label>

        <div>
          <div className="mb-1 grid grid-cols-12 gap-2 text-xs font-bold text-slate-500">
            <span className="col-span-6">Item</span><span className="col-span-2">Qty</span>
            <span className="col-span-3">Unit price (KES)</span><span className="col-span-1" />
          </div>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input className="input col-span-6" placeholder="e.g. Consultation" value={it.description}
                  onChange={(e) => setItem(i, "description", e.target.value)} required aria-label="Item description" />
                <input className="input col-span-2" type="number" min="1" step="1" value={it.quantity}
                  onChange={(e) => setItem(i, "quantity", e.target.value)} required aria-label="Quantity" />
                <input className="input col-span-3" type="number" min="0" step="0.01" value={it.unitPrice}
                  onChange={(e) => setItem(i, "unitPrice", e.target.value)} required aria-label="Unit price" />
                <button type="button" className="col-span-1 grid place-items-center rounded-lg text-pink-600 hover:bg-pink-100 disabled:opacity-30"
                  disabled={items.length === 1} onClick={() => setItems((r) => r.filter((_, n) => n !== i))} aria-label="Remove item">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-ghost mt-2" onClick={() => setItems((r) => [...r, { description: "", quantity: 1, unitPrice: "" }])}>
            <Plus className="h-4 w-4" /> Add item
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Discount (KES)
            <input className="input mt-1" type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">Due date
            <input className="input mt-1" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
        </div>
        <label className="block text-sm font-semibold">Notes
          <input className="input mt-1" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        <div className="rounded-xl bg-slate-100 p-4 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{kes(subtotal)}</span></div>
          {Number(discount) > 0 && <div className="flex justify-between"><span>Discount</span><span>- {kes(discount)}</span></div>}
          <div className="mt-1 flex justify-between text-base font-extrabold"><span>Total</span><span>{kes(total)}</span></div>
        </div>

        <Err>{error}</Err>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create invoice"}</button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- view, take payment, void ---------- */

function InvoiceDetail({ id, hospital, onClose, onChanged, onEdit }) {
  const { user } = useAuth();
  const [inv, setInv] = useState(null);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api(`/invoices/${id}`).then((d) => { setInv(d); setAmount(d.balance > 0 ? String(d.balance) : ""); }).catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function pay(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const updated = await api(`/invoices/${id}/payments`, { method: "POST", body: { amount: Number(amount), method, reference } });
      setInv(updated);
      setAmount(updated.balance > 0 ? String(updated.balance) : "");
      setReference("");
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function voidIt() {
    if (!window.confirm(`Void ${inv.invoiceNumber}? This can't be undone.`)) return;
    setError("");
    try {
      setInv(await api(`/invoices/${id}/void`, { method: "POST" }));
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Modal title={inv ? inv.invoiceNumber : "Invoice"} onClose={onClose} wide>
      {!inv && !error && <p className="text-slate-500">Loading…</p>}
      <Err>{error}</Err>
      {inv && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-lg font-extrabold">{inv.patient?.name}</div>
              <div className="text-sm text-slate-600">Issued {fmtDate(inv.createdAt)}{inv.dueDate ? ` · due ${fmtDate(inv.dueDate)}` : ""}</div>
            </div>
            <StatusBadge status={inv.status} />
            <div className="ml-auto flex gap-2">
              <button className="btn-ghost" onClick={() => printInvoice(inv, hospital)}><Printer className="h-4 w-4" /> Print</button>
              {inv.status !== "void" && <button className="btn-ghost" onClick={() => onEdit(inv)}><Pencil className="h-4 w-4" /> Edit</button>}
            </div>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500"><tr><th className="py-2">Item</th><th className="text-right">Qty</th><th className="text-right">Unit price</th><th className="text-right">Amount</th></tr></thead>
            <tbody>
              {inv.items.map((i, n) => (
                <tr key={n} className="border-t border-slate-200">
                  <td className="py-2">{i.description}</td><td className="text-right">{i.quantity}</td>
                  <td className="text-right">{kes(i.unitPrice)}</td><td className="text-right">{kes(i.quantity * i.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{kes(inv.subtotal)}</span></div>
            {inv.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>- {kes(inv.discount)}</span></div>}
            <div className="flex justify-between font-bold"><span>Total</span><span>{kes(inv.total)}</span></div>
            <div className="flex justify-between"><span>Paid</span><span>{kes(inv.paid)}</span></div>
            <div className="flex justify-between text-base font-extrabold"><span>Balance</span><span>{kes(inv.balance)}</span></div>
          </div>

          <div>
            <h3 className="card-title">Payments</h3>
            {inv.payments.length === 0 ? (
              <p className="mt-1 text-sm text-slate-600">No payments yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-200 text-sm">
                {inv.payments.map((p) => (
                  <li key={p._id} className="flex flex-wrap items-center gap-x-4 py-2">
                    <span className="w-28">{fmtDate(p.date)}</span>
                    <span className="capitalize">{p.method}{p.reference ? ` · ${p.reference}` : ""}</span>
                    {p.receivedBy?.name && <span className="text-slate-500">by {p.receivedBy.name}</span>}
                    <span className="ml-auto font-bold">{kes(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {(inv.status === "unpaid" || inv.status === "partial") && (
            <form onSubmit={pay} className="rounded-xl bg-slate-100 p-4">
              <h3 className="card-title">Record a payment</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <label className="text-sm font-semibold">Amount (KES)
                  <input className="input mt-1" type="number" min="0.01" step="0.01" max={inv.balance} value={amount} onChange={(e) => setAmount(e.target.value)} required />
                </label>
                <label className="text-sm font-semibold">Method
                  <select className="input mt-1" value={method} onChange={(e) => setMethod(e.target.value)}>
                    {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold sm:col-span-2">Reference (e.g. M-Pesa code)
                  <input className="input mt-1" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />
                </label>
              </div>
              <button className="btn-primary mt-3" disabled={busy}>{busy ? "Saving…" : "Record payment"}</button>
            </form>
          )}

          {user?.role === "admin" && inv.status !== "void" && inv.payments.length === 0 && (
            <button className="text-sm font-semibold text-pink-700 hover:underline" onClick={voidIt}>Void this invoice</button>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ---------- page ---------- */

export default function Billing() {
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hospital, setHospital] = useState({});
  const [view, setView] = useState(null);   // invoice id
  const [form, setForm] = useState(null);   // { invoice | null }

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    api("/public/overview").then((d) => setHospital(d.hospital)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page, limit: 10 });
      if (debounced) qs.set("search", debounced);
      if (status) qs.set("status", status);
      const [list, sum] = await Promise.all([api(`/invoices?${qs}`), api("/invoices/summary")]);
      setItems(list.items); setPages(list.pages || 1); setTotal(list.total); setSummary(sum);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, debounced, status]);
  useEffect(() => { load(); }, [load]);

  const cards = summary && [
    { label: "Outstanding balance", value: kes(summary.outstanding), sub: `${summary.unpaidCount} unpaid or part-paid` },
    { label: "Collected today", value: kes(summary.collectedToday) },
    { label: "Billed this month", value: kes(summary.billedThisMonth) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">Billing</h1>
        <button className="btn-primary ml-auto" onClick={() => setForm({ invoice: null })}><Plus className="h-4 w-4" /> New invoice</button>
      </div>

      {cards && (
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map((c) => (
            <div key={c.label} className="card p-4">
              <div className="text-xs font-semibold text-slate-500">{c.label}</div>
              <div className="mt-1 text-2xl font-extrabold">{c.value}</div>
              {c.sub && <div className="text-xs text-slate-500">{c.sub}</div>}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by invoice number or patient"
            className="w-full rounded-lg border border-white/10 bg-white/10 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-400 outline-none focus:border-violet-400" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status"
          className="rounded-lg border border-white/10 bg-ink-800 px-3 py-2 text-sm text-white outline-none focus:border-violet-400">
          <option value="">All statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Part paid</option>
          <option value="paid">Paid</option>
          <option value="void">Void</option>
        </select>
      </div>

      <Err>{error}</Err>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice</th><th>Patient</th><th>Date</th>
              <th className="text-right">Total</th><th className="text-right">Balance</th><th className="pl-4">Status</th>
              <th className="px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>}
            {!loading && items.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                {debounced || status ? "No invoices match your search." : 'No invoices yet. Use "New invoice" to create one.'}
              </td></tr>
            )}
            {!loading && items.map((inv) => (
              <tr key={inv._id} className="border-t border-slate-200">
                <td className="px-4 py-3 font-semibold">{inv.invoiceNumber}</td>
                <td>{inv.patient?.name ?? "—"}</td>
                <td>{fmtDate(inv.createdAt)}</td>
                <td className="text-right">{kes(inv.total)}</td>
                <td className="text-right font-semibold">{inv.status === "void" ? "—" : kes(inv.balance)}</td>
                <td className="pl-4"><StatusBadge status={inv.status} /></td>
                <td className="px-4">
                  <div className="flex justify-end">
                    <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-200" onClick={() => setView(inv._id)} aria-label={`Open ${inv.invoiceNumber}`}>
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-300">
        <span>{total} total</span>
        <div className="flex items-center gap-2">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="btn-ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </div>

      {view && !form && (
        <InvoiceDetail id={view} hospital={hospital} onClose={() => setView(null)} onChanged={load}
          onEdit={(inv) => setForm({ invoice: inv })} />
      )}
      {form && (
        <InvoiceForm invoice={form.invoice} onClose={() => setForm(null)}
          onSaved={(saved) => { setForm(null); load(); setView(saved._id); }} />
      )}
    </div>
  );
}
