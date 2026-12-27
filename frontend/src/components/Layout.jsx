import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, Stethoscope, Building2, BedDouble, Receipt,
  Pill, FlaskConical, Boxes, UserCog, BarChart3, Settings, Search, Bell, Menu, LogOut, HeartPulse, Globe, FileText,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/patients", label: "Patients", icon: Users },
  { to: "/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/records", label: "Medical Records", icon: FileText, roles: ["admin", "doctor", "nurse"] },
  { to: "/doctors", label: "Doctors", icon: Stethoscope },
  { to: "/departments", label: "Departments", icon: Building2 },
  { to: "/beds", label: "Ward & Beds", icon: BedDouble },
  { to: "/billing", label: "Billing", icon: Receipt, roles: ["admin", "receptionist"] },
  { to: "/pharmacy", label: "Pharmacy", icon: Pill },
  { to: "/lab-reports", label: "Lab Reports", icon: FlaskConical, roles: ["admin", "doctor", "nurse"] },
  { to: "/inventory", label: "Inventory", icon: Boxes, roles: ["admin", "pharmacist", "nurse", "doctor"] },
  { to: "/staff", label: "Staff", icon: UserCog, roles: ["admin"] },
  { to: "/reports", label: "Reports", icon: BarChart3, roles: ["admin"] },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function onSearch(e) {
    e.preventDefault();
    if (q.trim()) navigate(`/patients?search=${encodeURIComponent(q.trim())}`);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-950 via-ink-900 to-ink-800">
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-white/10 bg-[#0a1238] transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 px-5 py-5">
          <HeartPulse className="h-7 w-7 text-cyan-300" />
          <span className="text-lg font-extrabold leading-tight">Hospital<br />Management</span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {NAV.filter((n) => !n.roles || n.roles.includes(user?.role)).map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-gradient-to-r from-violet-600 to-indigo-500 text-white"
                    : "text-slate-300 hover:bg-white/10"
                }`
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="flex items-center gap-3 border-t border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/10">
          <Globe className="h-[18px] w-[18px]" /> Public site
        </Link>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-ink-900/80 px-4 py-3 backdrop-blur lg:px-6">
          <button className="rounded-lg p-2 hover:bg-white/10 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <form onSubmit={onSearch} className="relative max-w-xl flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search patient by name"
              className="w-full rounded-lg border border-white/10 bg-white/10 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-400 outline-none focus:border-violet-400"
            />
          </form>
          <div className="ml-auto flex items-center gap-3">
            <Bell className="h-5 w-5 text-slate-300" />
            <div className="hidden text-right sm:block">
              <div className="text-sm font-bold leading-tight">{user?.name}</div>
              <div className="text-xs capitalize text-slate-400">{user?.role}</div>
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-violet-600 font-bold">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <button onClick={logout} className="rounded-lg p-2 hover:bg-white/10" aria-label="Log out" title="Log out">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
