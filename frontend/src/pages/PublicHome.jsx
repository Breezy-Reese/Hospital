import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, Stethoscope, BedDouble, Phone, MapPin, Clock, Siren } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

export default function PublicHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  function load() {
    setError("");
    api("/public/overview").then(setData).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  const bookTo = user?.role === "patient" ? "/portal/book" : "/login";

  if (error) {
    return (
      <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
        <p className="font-bold">The hospital information didn't load</p>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button className="btn-primary mt-4" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!data) return <p className="p-6 text-slate-300">Loading…</p>;

  const { hospital, stats, departments, doctors } = data;

  return (
    <div className="space-y-6">
      <section className="py-6">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{hospital.name}</h1>
        <p className="mt-2 max-w-xl text-slate-300">
          See our departments and doctors, check what's available today, and book your appointment online.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to={user ? bookTo : "/login"} state={user ? undefined : { from: "/portal/book" }} className="btn-primary">
            <CalendarPlus className="h-4 w-4" /> Book an appointment
          </Link>
          {!user && <Link to="/register" className="btn-ghost">Create an account</Link>}
        </div>
      </section>

      {hospital.emergency && (
        <div className="flex items-center gap-3 rounded-2xl bg-pink-100 px-5 py-4 text-pink-800">
          <Siren className="h-6 w-6 shrink-0" />
          <p className="text-sm font-semibold">
            Emergency? Call <span className="text-lg font-extrabold">{hospital.emergency}</span> now. Don't wait to book online.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center gap-4 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-sky-100 text-sky-600"><Stethoscope className="h-6 w-6" /></div>
          <div><div className="text-xs font-semibold text-slate-500">Doctors available</div><div className="text-3xl font-extrabold">{stats.doctors}</div></div>
        </div>
        <div className="card flex items-center gap-4 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-100 text-emerald-600"><BedDouble className="h-6 w-6" /></div>
          <div><div className="text-xs font-semibold text-slate-500">Beds available</div><div className="text-3xl font-extrabold">{stats.bedsAvailable}</div></div>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-xl font-extrabold">Departments</h2>
        {departments.length === 0 ? (
          <p className="text-slate-300">No departments have been added yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <div key={d.id} className="card p-4">
                <h3 className="font-bold">{d.name}</h3>
                {d.description && <p className="mt-1 text-sm text-slate-600">{d.description}</p>}
                <p className="mt-3 text-sm text-slate-600">
                  {d.doctors} {d.doctors === 1 ? "doctor" : "doctors"} · {d.appointmentsToday} {d.appointmentsToday === 1 ? "appointment" : "appointments"} today
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-extrabold">Our doctors</h2>
        {doctors.length === 0 ? (
          <p className="text-slate-300">No doctors are listed yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((d) => (
              <div key={d.id} className="card flex items-center gap-3 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 font-bold text-violet-700">
                  {d.name.replace(/^Dr\.?\s*/i, "")[0]}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-bold">{d.name}</div>
                  <div className="text-sm text-slate-600">{d.department?.name}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(hospital.phone || hospital.address || hospital.hours.length > 0) && (
        <section className="card grid gap-5 p-5 sm:grid-cols-3">
          {hospital.hours.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 font-bold"><Clock className="h-4 w-4" /> Opening hours</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">{hospital.hours.map((h) => <li key={h}>{h}</li>)}</ul>
            </div>
          )}
          {hospital.phone && (
            <div>
              <h3 className="flex items-center gap-2 font-bold"><Phone className="h-4 w-4" /> Contact</h3>
              <p className="mt-2 text-sm text-slate-600">{hospital.phone}</p>
            </div>
          )}
          {hospital.address && (
            <div>
              <h3 className="flex items-center gap-2 font-bold"><MapPin className="h-4 w-4" /> Find us</h3>
              <p className="mt-2 text-sm text-slate-600">{hospital.address}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
