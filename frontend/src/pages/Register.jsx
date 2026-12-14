import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { useAuth, homePath } from "../context/AuthContext";

export default function Register() {
  const { user, signup } = useAuth();
  const [f, setF] = useState({ name: "", email: "", phone: "", age: "", gender: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homePath(user)} replace />;

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    if (f.password !== f.confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError("");
    try {
      const { confirm, ...payload } = f;
      await signup(payload); // redirect happens once the user is set
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="grid place-items-center py-6">
      <form onSubmit={onSubmit} className="card w-full max-w-md space-y-4 p-7">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-8 w-8 text-violet-600" />
          <h1 className="text-xl font-extrabold">Create a patient account</h1>
        </div>
        <label className="block text-sm font-semibold">
          Full name <span className="text-pink-600">*</span>
          <input className="input mt-1" value={f.name} onChange={set("name")} required autoFocus />
        </label>
        <label className="block text-sm font-semibold">
          Email <span className="text-pink-600">*</span>
          <input className="input mt-1" type="email" value={f.email} onChange={set("email")} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Phone
            <input className="input mt-1" value={f.phone} onChange={set("phone")} />
          </label>
          <label className="block text-sm font-semibold">
            Age
            <input className="input mt-1" type="number" min="0" value={f.age} onChange={set("age")} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Gender
          <select className="input mt-1" value={f.gender} onChange={set("gender")}>
            <option value="">Prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Password <span className="text-pink-600">*</span>
            <input className="input mt-1" type="password" minLength={6} value={f.password} onChange={set("password")} required />
          </label>
          <label className="block text-sm font-semibold">
            Confirm password <span className="text-pink-600">*</span>
            <input className="input mt-1" type="password" minLength={6} value={f.confirm} onChange={set("confirm")} required />
          </label>
        </div>
        {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        <p className="text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-bold text-violet-600 hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
