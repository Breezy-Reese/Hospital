import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, CalendarDays } from "lucide-react";
import { api } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { StatusBadge } from "../../components/Badge";
import { fmtDate, isUpcoming, toMinutes } from "../../utils/dates";

export default function PortalHome() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/portal/appointments").then((d) => setItems(d.items)).catch((e) => setError(e.message));
  }, []);

  const upcoming = (items || [])
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.date) - new Date(b.date) || toMinutes(a.time) - toMinutes(b.time));
  const next = upcoming[0];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Hello, {user.name.split(" ")[0]}</h1>
      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}

      <section className="card p-5">
        <h2 className="card-title">Your next appointment</h2>
        {!items && !error && <p className="mt-3 text-sm text-slate-500">Loading…</p>}
        {items && !next && (
          <p className="mt-3 text-sm text-slate-600">You have no upcoming appointments. Book one whenever you're ready.</p>
        )}
        {next && (
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <div className="text-lg font-extrabold">{fmtDate(next.date)} · {next.time}</div>
              <div className="text-sm text-slate-600">{next.doctor?.name} · {next.department?.name}</div>
            </div>
            <StatusBadge status={next.status} />
          </div>
        )}
        {items && <p className="mt-3 text-sm text-slate-500">{upcoming.length} upcoming in total</p>}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/portal/book" className="flex h-24 flex-col items-center justify-center gap-2 rounded-xl bg-sky-200 text-sm font-bold text-sky-800 transition hover:brightness-95">
          <CalendarPlus className="h-6 w-6" /> Book an appointment
        </Link>
        <Link to="/portal/appointments" className="flex h-24 flex-col items-center justify-center gap-2 rounded-xl bg-violet-200 text-sm font-bold text-violet-800 transition hover:brightness-95">
          <CalendarDays className="h-6 w-6" /> My appointments
        </Link>
      </div>
    </div>
  );
}
