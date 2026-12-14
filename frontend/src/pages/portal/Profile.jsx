import { useEffect, useState } from "react";
import { api } from "../../api";

const FIELDS = ["name", "email", "phone", "age", "gender", "address"];

export default function Profile() {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/portal/me")
      .then((p) => setForm(Object.fromEntries(FIELDS.map((k) => [k, p[k] ?? ""]))))
      .catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => {
    setSaved(false);
    setForm((s) => ({ ...s, [k]: e.target.value }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/portal/me", { method: "PUT", body: form });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!form) return error ? <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p> : <p className="text-slate-300">Loading…</p>;

  return (
    <form onSubmit={onSubmit} className="card max-w-xl space-y-4 p-6">
      <h1 className="text-xl font-extrabold">Your details</h1>
      <label className="block text-sm font-semibold">Full name
        <input className="input mt-1" value={form.name} onChange={set("name")} required />
      </label>
      <label className="block text-sm font-semibold">Email
        <input className="input mt-1" type="email" value={form.email} onChange={set("email")} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Phone
          <input className="input mt-1" value={form.phone} onChange={set("phone")} />
        </label>
        <label className="block text-sm font-semibold">Age
          <input className="input mt-1" type="number" min="0" value={form.age} onChange={set("age")} />
        </label>
      </div>
      <label className="block text-sm font-semibold">Gender
        <select className="input mt-1" value={form.gender} onChange={set("gender")}>
          <option value="">Prefer not to say</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="block text-sm font-semibold">Address
        <input className="input mt-1" value={form.address} onChange={set("address")} />
      </label>
      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      {saved && <p className="rounded-lg bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800" role="status">Your details are saved.</p>}
      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
