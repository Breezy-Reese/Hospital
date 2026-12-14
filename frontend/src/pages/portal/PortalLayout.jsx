import { NavLink, Outlet } from "react-router-dom";

const TABS = [
  { to: "/portal", label: "Overview", end: true },
  { to: "/portal/book", label: "Book appointment" },
  { to: "/portal/appointments", label: "My appointments" },
  { to: "/portal/profile", label: "Profile" },
];

export default function PortalLayout() {
  return (
    <div className="space-y-5">
      <nav className="flex gap-1 overflow-x-auto border-b border-white/10 pb-px">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                isActive ? "border-violet-400 text-white" : "border-transparent text-slate-400 hover:text-white"
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
