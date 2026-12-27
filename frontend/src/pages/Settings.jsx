import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

const ok = (m) => <p className="rounded-lg bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800" role="status">{m}</p>;
const bad = (m) => <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{m}</p>;

function AccountForm() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg("");
    setError("");
    if (newPassword && newPassword !== confirm) return setError("The two new passwords don't match.");
    setBusy(true);
    try {
      const body = { name };
      if (newPassword) Object.assign(body, { currentPassword, newPassword });
      const saved = await api("/account", { method: "PUT", body });
      updateUser({ name: saved.name });
      setCurrent(""); setNew(""); setConfirm("");
      setMsg(newPassword ? "Your details and password are saved." : "Your details are saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-extrabold">My account</h2>
      <div className="text-sm text-slate-600">{user.email} · <span className="capitalize">{user.role}</span></div>
      <label className="block text-sm font-semibold">Display name
        <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">Change password <span className="font-normal text-slate-500">(leave blank to keep it)</span></legend>
        <input className="input" type="password" placeholder="Current password" autoComplete="current-password"
          value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required={Boolean(newPassword)} aria-label="Current password" />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" type="password" placeholder="New password" autoComplete="new-password" minLength={6}
            value={newPassword} onChange={(e) => setNew(e.target.value)} aria-label="New password" />
          <input className="input" type="password" placeholder="Repeat new password" autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} required={Boolean(newPassword)} aria-label="Repeat new password" />
        </div>
      </fieldset>
      {error && bad(error)}
      {msg && ok(msg)}
      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

function HospitalForm() {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/settings/hospital")
      .then((h) => setF({ name: h.name, phone: h.phone, emergency: h.emergency, address: h.address, hours: h.hours.join("\n") }))
      .catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => { setMsg(""); setF((s) => ({ ...s, [k]: e.target.value })); };

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setError("");
    try {
      await api("/settings/hospital", { method: "PUT", body: { ...f, hours: f.hours.split("\n") } });
      setMsg("Saved. The public home page now shows these details.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!f) return error ? bad(error) : <p className="text-slate-300">Loading…</p>;

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      <h2 className="text-lg font-extrabold">Hospital details</h2>
      <p className="text-sm text-slate-600">These appear on the public home page. Clear a field to hide it there.</p>
      <label className="block text-sm font-semibold">Hospital name <span className="text-pink-600">*</span>
        <input className="input mt-1" value={f.name} onChange={set("name")} required maxLength={100} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Phone
          <input className="input mt-1" value={f.phone} onChange={set("phone")} maxLength={50} />
        </label>
        <label className="block text-sm font-semibold">Emergency number
          <input className="input mt-1" value={f.emergency} onChange={set("emergency")} maxLength={50} />
        </label>
      </div>
      <label className="block text-sm font-semibold">Address
        <input className="input mt-1" value={f.address} onChange={set("address")} maxLength={200} />
      </label>
      <label className="block text-sm font-semibold">Opening hours <span className="font-normal text-slate-500">(one line each)</span>
        <textarea className="input mt-1" rows={4} value={f.hours} onChange={set("hours")} />
      </label>
      {error && bad(error)}
      {msg && ok(msg)}
      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save hospital details"}</button>
    </form>
  );
}

export default function Settings() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-extrabold">Settings</h1>
      <AccountForm />
      {user.role === "admin" && <HospitalForm />}
    </div>
  );
}
