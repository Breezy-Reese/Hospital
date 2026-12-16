import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../../api";
import { StatusBadge } from "../../components/Badge";
import { fmtDate, isUpcoming, toMinutes } from "../../utils/dates";

function Row({ a, onCancel }) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 py-3 first:border-t-0">
      <div className="min-w-[10rem]">
        <div className="font-bold">{fmtDate(a.date)}</div>
        <div className="text-sm text-slate-600">{a.time}</div>
      </div>
      <div className="flex-1">
        <div className="font-semibold">{a.doctor?.name}</div>
        <div className="text-sm text-slate-600">{a.department?.name}</div>
      </div>
      <StatusBadge status={a.status} />
      {onCancel && a.status === "scheduled" && (
        <button className="btn-ghost" onClick={() => onCancel(a)}>Cancel</button>
      )}
    </li>
  );
}

export default function MyAppointments() {
  const location = useLocation();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api("/portal/appointments").then((d) => setItems(d.items)).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function onCancel(a) {
    if (!window.confirm(`Cancel your appointment on ${fmtDate(a.date)} at ${a.time}?`)) return;
    setError("");
    try {
      await api(`/portal/appointments/${a._id}/cancel`, { method: "PATCH" });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  const upcoming = (items || [])
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.date) - new Date(b.date) || toMinutes(a.time) - toMinutes(b.time));
  const past = (items || []).filter((a) => !isUpcoming(a));

  return (
    <div className="space-y-5">
      <div className="flex items-center">
        <h1 className="text-2xl font-extrabold">My appointments</h1>
        <Link to="/portal/book" className="btn-primary ml-auto">Book an appointment</Link>
      </div>

      {location.state?.booked && (
        <p className="rounded-lg bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800" role="status">
          Your appointment is booked.
        </p>
      )}
      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      {!items && !error && <p className="text-slate-500">Loading…</p>}

      {items && (
        <>
          <section className="card p-5">
            <h2 className="card-title">Upcoming</h2>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">Nothing booked yet.</p>
            ) : (
              <ul className="mt-2">{upcoming.map((a) => <Row key={a._id} a={a} onCancel={onCancel} />)}</ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="card-title">Past and cancelled</h2>
            {past.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">No past appointments.</p>
            ) : (
              <ul className="mt-2">{past.map((a) => <Row key={a._id} a={a} />)}</ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
