import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, X } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { localDateStr } from "../utils/dates";

const getPath = (obj, path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

// Appointments store times like "10:30 AM"; <input type="time"> works in "10:30" / "14:30".
const to24 = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t || "");
  if (!m) return t || "";
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};
const to12 = (t) => {
  const m = /^(\d{2}):(\d{2})$/.exec(t || "");
  if (!m) return t;
  const h = Number(m[1]);
  return `${String(h % 12 || 12).padStart(2, "0")}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};

function toForm(fields, row) {
  const f = {};
  fields.forEach((fd) => {
    let v = row ? row[fd.name] : undefined;
    if (v && typeof v === "object" && v._id) v = v._id;
    if (fd.type === "date" && v) v = String(v).slice(0, 10);
    if (fd.type === "time12" && v) v = to24(v);
    if (fd.type === "checkbox") v = v === undefined ? Boolean(fd.defaultValue) : Boolean(v);
    if (!row && fd.defaultToday && !v) v = localDateStr();
    f[fd.name] = v ?? (fd.type === "checkbox" ? false : "");
  });
  return f;
}

function toPayload(fields, form) {
  const p = {};
  fields.forEach((fd) => {
    let v = form[fd.name];
    if (v === "" || v == null) return;
    if (fd.type === "number") v = Number(v);
    if (fd.type === "time12") v = to12(v);
    p[fd.name] = v;
  });
  return p;
}

const normalize = (opts = []) =>
  opts.map((o) => (typeof o === "string" ? { value: o, label: o.replace("_", " ") } : o));

export default function ResourcePage({ config }) {
  const { endpoint, title, singular, columns, fields, searchable = true } = config;
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState(params.get("search") || "");
  const [debounced, setDebounced] = useState(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [options, setOptions] = useState({});
  const [modal, setModal] = useState(null); // { editing: row | null }
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Keep the box in sync when the top-bar search navigates here with ?search=
  const urlSearch = params.get("search");
  useEffect(() => {
    if (urlSearch !== null) setSearch(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page, limit: 10 });
      if (debounced) qs.set("search", debounced);
      const data = await api(`/${endpoint}?${qs}`);
      setItems(data.items);
      setPages(data.pages || 1);
      setTotal(data.total);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, debounced]);
  useEffect(() => { load(); }, [load]);

  // Dropdown options for reference fields (e.g. department, doctor, patient)
  useEffect(() => {
    fields.filter((f) => f.optionsFrom).forEach(async (f) => {
      try {
        const data = await api(`/${f.optionsFrom}?limit=500`);
        setOptions((o) => ({ ...o, [f.name]: data.items.map((i) => ({ value: i._id, label: i.name })) }));
      } catch { /* the form shows an empty list; the main error banner covers connectivity */ }
    });
  }, [fields]);

  function openNew() {
    setForm(toForm(fields, null));
    setFormError("");
    setModal({ editing: null });
  }
  function openEdit(row) {
    setForm(toForm(fields, row));
    setFormError("");
    setModal({ editing: row });
  }

  // Quick actions on the dashboard link here with ?new=1
  useEffect(() => {
    if (params.get("new") === "1") {
      openNew();
      const p = new URLSearchParams(params);
      p.delete("new");
      setParams(p, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e) => e.key === "Escape" && setModal(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  async function onSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const body = toPayload(fields, form);
      if (modal.editing) await api(`/${endpoint}/${modal.editing._id}`, { method: "PUT", body });
      else await api(`/${endpoint}`, { method: "POST", body });
      setModal(null);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(row) {
    if (!window.confirm(`Delete this ${singular}? This can't be undone.`)) return;
    try {
      await api(`/${endpoint}/${row._id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const isAdmin = user?.role === "admin";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <button className="btn-primary ml-auto" onClick={openNew}>
          <Plus className="h-4 w-4" /> Add {singular}
        </button>
      </div>

      {searchable && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}`}
            className="w-full rounded-lg border border-white/10 bg-white/10 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-400 outline-none focus:border-violet-400"
          />
        </div>
      )}

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs text-slate-500">
            <tr>
              {columns.map((c) => <th key={c.label} className="px-4 py-3">{c.label}</th>)}
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={columns.length + 1} className="px-4 py-8 text-center text-slate-500">Loading…</td></tr>}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-slate-500">
                  {debounced ? `No ${title.toLowerCase()} match "${debounced}".` : `No ${title.toLowerCase()} yet. Use "Add ${singular}" to create one.`}
                </td>
              </tr>
            )}
            {!loading && items.map((row) => (
              <tr key={row._id} className="border-t border-slate-200">
                {columns.map((c) => (
                  <td key={c.label} className="px-4 py-3">
                    {c.render ? c.render(row) : getPath(row, c.key) ?? "—"}
                  </td>
                ))}
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-200" onClick={() => openEdit(row)} aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </button>
                    {isAdmin && (
                      <button className="rounded-lg p-2 text-pink-600 hover:bg-pink-100" onClick={() => onDelete(row)} aria-label="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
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

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}>
          <form onSubmit={onSave} role="dialog" aria-modal="true" aria-label={`${modal.editing ? "Edit" : "Add"} ${singular}`}
            className="card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{modal.editing ? "Edit" : "Add"} {singular}</h2>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg p-1 hover:bg-slate-200" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            {fields.map((f) => {
              const set = (v) => setForm((s) => ({ ...s, [f.name]: v }));
              const isReq = f.required || (f.requiredOnCreate && !modal.editing) || Boolean(f.requiredWhen && f.requiredWhen(form));
              if (f.hideWhen && f.hideWhen(user, form)) return null;
              if (f.type === "checkbox") {
                return (
                  <label key={f.name} className="flex items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" checked={form[f.name]} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-violet-600" />
                    {f.label}
                  </label>
                );
              }
              return (
                <label key={f.name} className="block text-sm font-semibold">
                  {f.label}{isReq && <span className="text-pink-600"> *</span>}{f.hint && modal.editing && <span className="block text-xs font-normal text-slate-500">{f.hint}</span>}
                  {f.optionsFrom || f.options ? (
                    <>
                      <select className="input mt-1" required={isReq} value={form[f.name]} onChange={(e) => set(e.target.value)}>
                        <option value="">{isReq ? "Select…" : "None"}</option>
                        {normalize(f.options || options[f.name]).map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      {f.optionsFrom && options[f.name] && options[f.name].length === 0 && (
                        <span className="mt-1 block text-xs font-normal text-pink-700">
                          Nothing to choose from yet. Add it on its own page first, then come back.
                        </span>
                      )}
                    </>
                  ) : f.type === "textarea" ? (
                    <textarea className="input mt-1" rows={3} required={isReq} value={form[f.name]} onChange={(e) => set(e.target.value)} />
                  ) : (
                    <input
                      className="input mt-1"
                      type={f.type === "time12" ? "time" : f.type || "text"}
                      required={isReq}
                      min={f.type === "number" ? 0 : undefined}
                      autoComplete={f.type === "password" ? "new-password" : undefined}
                      value={form[f.name]}
                      onChange={(e) => set(e.target.value)}
                    />
                  )}
                </label>
              );
            })}

            {formError && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{formError}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn-primary" disabled={saving}>{saving ? "Saving…" : `Save ${singular}`}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
