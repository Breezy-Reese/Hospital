import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CalendarClock, FlaskConical, FilePlus2 } from "lucide-react";
import { api } from "../api";
import { StatusBadge } from "../components/Badge";
import { fmtDate } from "../utils/dates";

function Stat({ icon: Icon, tint, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tint}`}><Icon className="h-6 w-6" /></div>
      <div>
        <div className="text-xs font-semibold text-slate-500">{label}</div>
        <div className="text-3xl font-extrabold">{value}</div>
      </div>
    </div>
  );
}

export default function DoctorHome() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api("/doctor/overview").then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function setStatus(id, status) {
    try {
      await api(`/doctor/appointments/${id}/status`, { method: "PATCH", body: { status } });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!data) {
    if (!error) return <p className="p-6 text-slate-300">Loading…</p>;
    // Retrying can't fix a missing link, so say what to do instead
    const notLinked = /link/i.test(error);
    return (
      <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
        <p className="font-bold">{notLinked ? "Your account isn't linked to a doctor profile" : "Your workspace didn't load"}</p>
        <p className="mt-1 text-sm text-slate-600">
          {notLinked
            ? "An administrator needs to open Staff, edit your account and choose your Doctor profile. Then sign out and back in."
            : error}
        </p>
        {!notLinked && <button className="btn-primary mt-4" onClick={load}>Try again</button>}
      </div>
    );
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const done = data.today.filter((a) => a.status === "completed").length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">{greeting}, {data.doctor.name}</h1>
        <p className="text-sm text-slate-300">{data.doctor.department}</p>
      </div>

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={CalendarCheck} tint="bg-violet-100 text-violet-600" label="Today's appointments" value={`${done} / ${data.today.length} done`} />
        <Stat icon={CalendarClock} tint="bg-sky-100 text-sky-600" label="Booked in the next 7 days" value={data.upcomingCount} />
        <Stat icon={FlaskConical} tint="bg-amber-100 text-amber-600" label="Lab tests awaiting results" value={data.pendingLabs.length} />
      </div>

      <section className="card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="card-title">Today's patients</h2>
          <Link to="/records?new=1" className="btn-primary ml-auto"><FilePlus2 className="h-4 w-4" /> Write a record</Link>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr><th className="py-2">Time</th><th>Patient</th><th>Reason</th><th>Status</th><th className="text-right">Action</th></tr>
            </thead>
            <tbody>
              {data.today.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-slate-500">No appointments booked for today.</td></tr>
              )}
              {data.today.map((a) => (
                <tr key={a.id} className="border-t border-slate-200">
                  <td className="py-3 font-semibold">{a.time}</td>
                  <td>
                    <div className="font-semibold">{a.patient?.name ?? "—"}</div>
                    <div className="text-xs text-slate-500">
                      {[a.patient?.age && `${a.patient.age} yrs`, a.patient?.gender].filter(Boolean).join(" · ")}
                    </div>
                  </td>
                  <td className="max-w-[14rem] truncate text-slate-600">{a.notes || "—"}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="text-right">
                    {a.status === "scheduled" && <button className="btn-ghost" onClick={() => setStatus(a.id, "in_progress")}>Start</button>}
                    {a.status === "in_progress" && <button className="btn-primary" onClick={() => setStatus(a.id, "completed")}>Complete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex items-center">
          <h2 className="card-title">Lab tests you requested</h2>
          <Link to="/lab-reports" className="ml-auto text-sm font-bold text-violet-600 hover:underline">All lab reports</Link>
        </div>
        {data.pendingLabs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">No tests are waiting for results.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-200 text-sm">
            {data.pendingLabs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 py-2.5">
                <span className="font-semibold">{l.testName}</span>
                <span className="text-slate-600">{l.patient}</span>
                <span className="text-slate-500">requested {fmtDate(l.requestedDate)}</span>
                <span className="ml-auto"><StatusBadge status={l.status} /></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
