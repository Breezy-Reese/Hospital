import { Link, NavLink, Outlet } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { useAuth, homePath } from "../context/AuthContext";

export default function PublicLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-950 via-ink-900 to-ink-800">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ink-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold">
            <HeartPulse className="h-6 w-6 text-cyan-300" /> Hospital Care
          </Link>
          <nav className="ml-auto flex items-center gap-2 text-sm font-semibold">
            <NavLink to="/" end className={({ isActive }) => `px-3 py-2 ${isActive ? "text-white" : "text-slate-300 hover:text-white"}`}>
              Home
            </NavLink>
            {user ? (
              <>
                <Link to={homePath(user)} className="btn-ghost">
                  {user.role === "patient" ? "My portal" : "Staff dashboard"}
                </Link>
                <button onClick={logout} className="btn-primary">Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="px-3 py-2 text-slate-300 hover:text-white">Sign in</Link>
                <Link to="/register" className="btn-primary">Create account</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 lg:p-6">
        <Outlet />
      </main>
    </div>
  );
}
