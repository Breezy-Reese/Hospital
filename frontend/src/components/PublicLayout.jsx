import { Link, NavLink, Outlet } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { useAuth, homePath } from "../context/AuthContext";

export default function PublicLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="public-theme flex min-h-screen flex-col bg-[#f3f8f7] text-[#0f2f38]">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-700">
              <HeartPulse className="h-5 w-5 text-white" />
            </span>
            Hospital Care
          </Link>
          <nav className="ml-auto flex items-center gap-2 text-sm font-semibold">
            <NavLink to="/" end className={({ isActive }) => `px-3 py-2 ${isActive ? "text-teal-800" : "text-slate-600 hover:text-[#0f2f38]"}`}>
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
                <Link to="/login" className="px-3 py-2 text-slate-600 hover:text-[#0f2f38]">Sign in</Link>
                <Link to="/register" className="btn-primary">Create account</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-sm text-slate-500">
        Hospital Care Portal
        {!user && <> · <Link to="/login" className="font-semibold text-slate-700 hover:text-teal-800">Staff sign in</Link></>}
      </footer>
    </div>
  );
}
