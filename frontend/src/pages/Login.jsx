import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { useAuth, homePath } from "../context/AuthContext";

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Send people back to the page they wanted, but only if their role may open it.
  const from = location.state?.from;
  const dest = (u) => (from && (u.role === "patient") === from.startsWith("/portal") ? from : homePath(u));
  if (user) return <Navigate to={dest(user)} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password); // the redirect above runs once the user is set
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[70vh] place-items-center">
      <form onSubmit={onSubmit} className="card w-full max-w-sm space-y-4 p-7">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-8 w-8 text-violet-600" />
          <h1 className="text-xl font-extrabold">Sign in</h1>
        </div>
        <p className="text-sm text-slate-600">Patients and hospital staff use the same sign-in.</p>
        <label className="block text-sm font-semibold">
          Email
          <input className="input mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input className="input mt-1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="text-center text-sm text-slate-600">
          New patient? <Link to="/register" className="font-bold text-violet-600 hover:underline">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
