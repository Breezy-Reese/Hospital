import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarPlus, Stethoscope, BedDouble, Phone, MapPin, Clock, Siren, HeartPulse, Baby, Bone,
  Flower2, Brain, Eye, Smile, UserPlus, MousePointerClick, DoorOpen, ArrowRight,
} from "lucide-react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

/* ---------- helpers ---------- */

function useCountUp(target, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      return;
    }
    let raf, start;
    const step = (t) => {
      if (start === undefined) start = t;
      const p = Math.min((t - start) / ms, 1);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

const DEPT_ICONS = [
  [/cardio|heart/i, HeartPulse],
  [/pediat|child/i, Baby],
  [/ortho|bone|spine/i, Bone],
  [/gyn|matern|obstet|women/i, Flower2],
  [/neuro|brain|psych/i, Brain],
  [/eye|ophth/i, Eye],
  [/dent/i, Smile],
];
const deptIcon = (name) => (DEPT_ICONS.find(([re]) => re.test(name)) || [null, Stethoscope])[1];

const AVATARS = [
  "from-teal-600 to-emerald-400", "from-sky-600 to-cyan-400", "from-indigo-500 to-sky-400",
  "from-emerald-600 to-lime-400", "from-cyan-600 to-teal-400",
];

function DoctorCard({ d, i }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="card overflow-hidden">
      <div className={`relative aspect-[4/3] bg-gradient-to-br ${AVATARS[i % AVATARS.length]}`}>
        {d.photo && !failed ? (
          <img src={d.photo} alt={d.name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-6xl font-extrabold text-white/90">
            {d.name.replace(/^Dr\.?\s*/i, "")[0]}
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="font-extrabold">{d.name}</div>
        <div className="text-sm text-slate-600">{d.department?.name}</div>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

export default function PublicHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  function load() {
    setError("");
    api("/public/overview").then(setData).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  // Hooks must run on every render, so compute with safe defaults before the early returns.
  const openSlots = data ? data.departments.reduce((s, d) => s + d.slotsOpen, 0) : 0;
  const openCount = useCountUp(openSlots);

  if (error) {
    return (
      <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
        <p className="font-bold">The hospital information didn't load</p>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button className="btn-primary mt-4" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!data) return <p className="p-6 text-slate-500">Loading…</p>;

  const { hospital, stats, departments, doctors } = data;
  const tel = (n) => `tel:${n.replace(/[^\d+]/g, "")}`;
  const bookTo = user?.role === "patient" ? "/portal/book" : "/login";
  const bookState = user ? undefined : { from: "/portal/book" };

  return (
    <div className="space-y-14 pb-6">
      <style>{`
        @keyframes ecg-run { from { stroke-dashoffset: 520; } to { stroke-dashoffset: 0; } }
        .ecg-line { stroke-dasharray: 520; animation: ecg-run 2.6s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .ecg-line { animation: none; stroke-dashoffset: 0; } }
      `}</style>

      {/* ---------- Hero ---------- */}
      <section className="grid items-center gap-8 pt-4 lg:grid-cols-2 lg:gap-12">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            {hospital.name}
          </h1>
          <p className="mt-4 max-w-md text-lg text-slate-600">
            See a doctor without the queue. Check who is available today and book your visit online.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to={bookTo} state={bookState} className="btn-primary px-6 py-3 text-base">
              <CalendarPlus className="h-5 w-5" /> Book an appointment
            </Link>
            {!user && <Link to="/register" className="btn-ghost px-6 py-3 text-base">Create an account</Link>}
          </div>
          {hospital.phone && (
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-600">
              <Phone className="h-4 w-4" /> Prefer to call?{" "}
              <a href={tel(hospital.phone)} className="font-bold text-teal-800 hover:underline">{hospital.phone}</a>
            </p>
          )}
        </div>

        {/* Put your own photo at frontend/public/images/hero.jpg; the gradient shows until then */}
        <div
          className="relative min-h-[340px] overflow-hidden rounded-3xl lg:min-h-[440px]"
          style={{ backgroundImage: "url(/images/hero.jpg), linear-gradient(135deg,#0f766e,#34d399)", backgroundSize: "cover", backgroundPosition: "center" }}
        >
          <HeartPulse className="absolute -right-6 -top-6 h-48 w-48 text-white/10" aria-hidden="true" />
          <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white p-5 shadow-xl shadow-teal-950/20 sm:inset-x-6 sm:bottom-6">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
              Available today
            </div>
            <div className="mt-2 flex items-end gap-6">
              <div>
                <div className="text-5xl font-extrabold leading-none tabular-nums text-teal-800">{openCount}</div>
                <div className="mt-1 text-sm font-semibold text-slate-600">appointment slots open</div>
              </div>
              <div className="ml-auto flex gap-5 text-sm text-slate-600">
                <div className="flex items-center gap-1.5"><Stethoscope className="h-4 w-4 text-teal-700" /><b className="text-[#0f2f38]">{stats.doctors}</b> doctors</div>
                <div className="flex items-center gap-1.5"><BedDouble className="h-4 w-4 text-teal-700" /><b className="text-[#0f2f38]">{stats.bedsAvailable}</b> beds free</div>
              </div>
            </div>
            <svg viewBox="0 0 400 80" className="mt-3 h-10 w-full" role="img" aria-label="Heartbeat line">
              <path className="ecg-line" fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
                d="M0 40 H90 L105 40 L115 10 L128 70 L140 25 L150 40 H240 L255 40 L265 20 L275 58 L285 40 H400" />
            </svg>
          </div>
        </div>
      </section>

      {/* ---------- Emergency ---------- */}
      {hospital.emergency && (
        <a href={tel(hospital.emergency)} className="flex items-center gap-4 rounded-2xl bg-rose-600 px-5 py-4 text-white shadow-md shadow-rose-900/20">
          <Siren className="h-8 w-8 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-rose-100">In an emergency, don't book online. Call now:</div>
            <div className="text-2xl font-extrabold tracking-wide">{hospital.emergency}</div>
          </div>
        </a>
      )}

      {/* ---------- Departments ---------- */}
      <section>
        <h2 className="text-2xl font-extrabold">Choose your department</h2>
        <p className="mt-1 text-slate-600">The green bar shows how many of today's slots are still open.</p>
        {departments.length === 0 ? (
          <p className="mt-4 text-slate-600">No departments have been added yet.</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => {
              const Icon = deptIcon(d.name);
              const openPct = d.slotsTotal ? (d.slotsOpen / d.slotsTotal) * 100 : 0;
              return (
                <div key={d.id} className="card flex flex-col p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-teal-50 text-teal-700">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-extrabold leading-tight">{d.name}</h3>
                  </div>
                  {d.description && <p className="mt-3 text-sm text-slate-600">{d.description}</p>}
                  <div className="mt-auto pt-4">
                    {d.doctors === 0 ? (
                      <p className="text-sm text-slate-500">No doctors assigned yet</p>
                    ) : (
                      <>
                        <div className="h-2 rounded-full bg-slate-200">
                          <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${openPct}%` }} />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-sm text-slate-600">
                          <span>{d.doctors} {d.doctors === 1 ? "doctor" : "doctors"}</span>
                          <span className="font-semibold text-emerald-700">{d.slotsOpen} of {d.slotsTotal} slots open today</span>
                        </div>
                      </>
                    )}
                    <Link to={bookTo} state={bookState} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-teal-800 hover:underline">
                      Book now <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------- Doctors ---------- */}
      <section>
        <h2 className="text-2xl font-extrabold">Meet our doctors</h2>
        {doctors.length === 0 ? (
          <p className="mt-4 text-slate-600">No doctors are listed yet.</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {doctors.map((d, i) => <DoctorCard key={d.id} d={d} i={i} />)}
          </div>
        )}
      </section>

      {/* ---------- Steps (a real sequence) ---------- */}
      <section>
        <h2 className="text-2xl font-extrabold">Book in three steps</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            { icon: UserPlus, title: "Create your account", text: "Sign up with your email. It takes under a minute." },
            { icon: MousePointerClick, title: "Pick a doctor and time", text: "Choose a department, a doctor and a free slot that suits you." },
            { icon: DoorOpen, title: "Come in for your visit", text: "Your appointment shows in your portal, where you can cancel if plans change." },
          ].map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="card flex gap-4 p-5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-700 font-extrabold text-white">{i + 1}</div>
              <div>
                <div className="flex items-center gap-2 font-extrabold"><Icon className="h-4 w-4 text-teal-700" /> {title}</div>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Visit info ---------- */}
      {(hospital.phone || hospital.address || hospital.hours.length > 0) && (
        <section className="grid gap-6 rounded-3xl bg-teal-900 p-6 text-teal-50 sm:p-8 md:grid-cols-3">
          {hospital.hours.length > 0 && (
            <div>
              <h3 className="flex items-center gap-2 font-extrabold text-white"><Clock className="h-5 w-5" /> Opening hours</h3>
              <ul className="mt-3 space-y-1.5 text-sm">{hospital.hours.map((h) => <li key={h}>{h}</li>)}</ul>
            </div>
          )}
          {hospital.phone && (
            <div>
              <h3 className="flex items-center gap-2 font-extrabold text-white"><Phone className="h-5 w-5" /> Call us</h3>
              <a href={tel(hospital.phone)} className="mt-3 inline-block text-lg font-bold hover:underline">{hospital.phone}</a>
            </div>
          )}
          {hospital.address && (
            <div>
              <h3 className="flex items-center gap-2 font-extrabold text-white"><MapPin className="h-5 w-5" /> Find us</h3>
              <p className="mt-3 text-sm">{hospital.address}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
