import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import {
  Users, CalendarDays, Stethoscope, BedDouble, TrendingUp, TrendingDown, UserPlus, CalendarPlus, Pill,
} from "lucide-react";
import { api } from "../api";
import { StatusBadge } from "../components/Badge";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const BAR_COLORS = [
  "from-violet-600 to-indigo-500", "from-sky-500 to-cyan-400", "from-sky-400 to-teal-300",
  "from-amber-400 to-orange-400", "from-pink-500 to-rose-400",
];

// Backend only returns days that have patients; fill the last 7 days so the line is continuous.
function buildTrend(trend = []) {
  const map = Object.fromEntries(trend.map((t) => [t.date, t.count]));
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ day: WEEKDAYS[d.getDay()], count: map[d.toISOString().slice(0, 10)] || 0 });
  }
  return out;
}

function StatCard({ icon: Icon, tint, label, value, suffix, change }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${tint}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-500">{label}</div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold">{value}</span>
          {suffix && <span className="text-lg font-bold text-slate-500">{suffix}</span>}
          {change != null && (
            <span className={`flex items-center gap-0.5 text-xs font-bold ${change >= 0 ? "text-emerald-600" : "text-pink-600"}`}>
              {change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {change >= 0 ? "+" : ""}{change}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Donut({ slices, center, sub }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const data = total ? slices : [{ name: "None", value: 1, color: "#cbd5e1" }];
  return (
    <div className="relative h-40 w-40 shrink-0">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={50} outerRadius={72} paddingAngle={total ? 2 : 0} stroke="none">
            {data.map((s) => <Cell key={s.name} fill={s.color} />)}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-extrabold leading-none">{center}</div>
          {sub && <div className="mt-1 text-xs font-semibold text-slate-500">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

function Legend({ items }) {
  return (
    <ul className="space-y-2 text-sm">
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} />
          <span className="text-slate-600">{i.name}</span>
          <span className="ml-auto pl-4 font-bold">{i.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  function load() {
    setError("");
    api("/dashboard").then(setData).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  if (error) {
    return (
      <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
        <p className="font-bold">The dashboard didn't load</p>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button className="btn-primary mt-4" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!data) return <p className="p-6 text-slate-300">Loading dashboard…</p>;

  const { stats, bedOccupancy, patientsByDepartment, patientTrend, appointmentStatus, todaysAppointments } = data;
  const maxDept = Math.max(1, ...patientsByDepartment.map((d) => d.count));

  const bedSlices = [
    { name: "Occupied", value: bedOccupancy.occupied, color: "#7c3aed" },
    { name: "Available", value: bedOccupancy.available, color: "#38bdf8" },
  ];
  const apptSlices = [
    { name: "Completed", value: appointmentStatus.completed, color: "#22c55e" },
    { name: "Scheduled", value: appointmentStatus.scheduled, color: "#3b82f6" },
    { name: "In Progress", value: appointmentStatus.in_progress, color: "#f59e0b" },
    { name: "Cancelled", value: appointmentStatus.cancelled, color: "#ec4899" },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Hospital Management Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} tint="bg-violet-100 text-violet-600" label="Total Patients"
          value={stats.totalPatients.toLocaleString()} change={stats.totalPatientsChange} />
        <StatCard icon={CalendarDays} tint="bg-pink-100 text-pink-600" label="Today's Appointments"
          value={stats.todayAppointments} change={stats.todayAppointmentsChange} />
        <StatCard icon={Stethoscope} tint="bg-sky-100 text-sky-600" label="Active Doctors" value={stats.activeDoctors} />
        <StatCard icon={BedDouble} tint="bg-emerald-100 text-emerald-600" label="Available Beds"
          value={stats.availableBeds} suffix={`/ ${stats.totalBeds}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-2">
          <h2 className="card-title">Bed Occupancy</h2>
          <div className="mt-3 flex items-center gap-6">
            <Donut slices={bedSlices} center={`${bedOccupancy.percent}%`} />
            <div className="flex-1"><Legend items={bedSlices} /></div>
          </div>
        </section>

        <section className="card p-5 lg:col-span-3">
          <h2 className="card-title">Patients by Department</h2>
          <ul className="mt-4 space-y-3">
            {patientsByDepartment.length === 0 && <li className="text-sm text-slate-500">No patients registered yet.</li>}
            {patientsByDepartment.map((d, i) => (
              <li key={d.department} className="flex items-center gap-3 text-sm">
                <span className="w-32 shrink-0 text-slate-600">{d.department}</span>
                <div className="h-3 flex-1 rounded-full bg-slate-200">
                  <div className={`h-3 rounded-full bg-gradient-to-r ${BAR_COLORS[i % BAR_COLORS.length]}`}
                    style={{ width: `${(d.count / maxDept) * 100}%` }} />
                </div>
                <span className="w-10 text-right font-bold">{d.count}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <h2 className="card-title">New Patients (Last 7 Days)</h2>
          <div className="mt-3 h-52">
            <ResponsiveContainer>
              <AreaChart data={buildTrend(patientTrend)} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#cbd5e1" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="count" name="Patients" stroke="#7c3aed" strokeWidth={2.5}
                  fill="url(#trend)" dot={{ r: 3, fill: "#7c3aed" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5 lg:col-span-2">
          <h2 className="card-title">Appointment Status</h2>
          <div className="mt-3 flex items-center gap-6">
            <Donut slices={apptSlices} center={appointmentStatus.total} sub="Today" />
            <div className="flex-1"><Legend items={apptSlices} /></div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="card-title">Today's Appointments</h2>
            <Link to="/appointments" className="text-sm font-bold text-violet-600 hover:underline">View all</Link>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr><th className="py-2">Patient</th><th>Doctor</th><th>Department</th><th>Time</th><th>Status</th></tr>
              </thead>
              <tbody>
                {todaysAppointments.length === 0 && (
                  <tr><td colSpan={5} className="py-6 text-center text-slate-500">No appointments booked for today.</td></tr>
                )}
                {todaysAppointments.map((a) => (
                  <tr key={a.id} className="border-t border-slate-200">
                    <td className="py-2.5 font-semibold">{a.patient}</td>
                    <td>{a.doctor}</td>
                    <td>{a.department}</td>
                    <td>{a.time}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div> 
        </section>

        <section className="card p-5 lg:col-span-2">
          <h2 className="card-title">Quick Actions</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {[
              { to: "/patients?new=1", label: "Add Patient", icon: UserPlus, tint: "bg-violet-200 text-violet-700" },
              { to: "/appointments?new=1", label: "Book Appointment", icon: CalendarPlus, tint: "bg-sky-200 text-sky-700" },
              { to: "/beds", label: "Manage Beds", icon: BedDouble, tint: "bg-emerald-200 text-emerald-700" },
              { to: "/pharmacy", label: "Pharmacy Stock", icon: Pill, tint: "bg-pink-200 text-pink-700" },
            ].map(({ to, label, icon: Icon, tint }) => (
              <Link key={to} to={to}
                className={`flex h-24 flex-col items-center justify-center gap-2 rounded-xl text-center text-sm font-bold transition hover:brightness-95 ${tint}`}>
                <Icon className="h-6 w-6" />
                {label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
