import { NavLink, Outlet } from "react-router-dom";

const TABS = [
  { to: "/portal", label: "Overview", end: true },
  { to: "/portal/book", label: "Book appointment" },
  { to: "/portal/appointments", label: "My appointments" },
  { to: "/portal/records", label: "My records" },
  { to: "/portal/lab-results", label: "Lab results" },
  { to: "/portal/bills", label: "My bills" },
  { to: "/portal/profile", label: "Profile" },
];

export default function PortalLayout() {
  return (
    <div className="space-y-5">
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                isActive ? "border-teal-700 text-[#0f2f38]" : "border-transparent text-slate-500 hover:text-[#0f2f38]"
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
