import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import { localDateStr } from "../../utils/dates";

export default function BookAppointment() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [dept, setDept] = useState("");
  const [doctor, setDoctor] = useState("");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState([]);
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/public/overview").then(setOverview).catch((e) => setError(e.message));
  }, []);

  const doctors = (overview?.doctors || []).filter((d) => d.department?.id === dept);

  function loadSlots(docId, day) {
    setTime("");
    setSlots([]);
    if (!docId || !day) return;
    api(`/public/booked-slots?doctor=${docId}&date=${day}`)
      .then((d) => setSlots(d.slots))
      .catch((e) => setError(e.message));
  }

  function onDept(e) {
    setDept(e.target.value);
    setDoctor("");
    setSlots([]);
    setTime("");
  }
  function onDoctor(e) {
    setDoctor(e.target.value);
    loadSlots(e.target.value, date);
  }
  function onDate(e) {
    setDate(e.target.value);
    loadSlots(doctor, e.target.value);
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!time) return setError("Choose a time for your appointment.");
    setBusy(true);
    setError("");
    try {
      await api("/portal/appointments", { method: "POST", body: { doctor, date, time, notes } });
      navigate("/portal/appointments", { state: { booked: true } });
    } catch (err) {
      setError(err.message);
      loadSlots(doctor, date); // refresh in case the slot was just taken
      setBusy(false);
    }
  }

  if (!overview && !error) return <p className="text-slate-300">Loading…</p>;

  return (
    <form onSubmit={onSubmit} className="card max-w-2xl space-y-5 p-6">
      <h1 className="text-xl font-extrabold">Book an appointment</h1>

      <label className="block text-sm font-semibold">
        Department
        <select className="input mt-1" value={dept} onChange={onDept} required>
          <option value="">Select a department…</option>
          {(overview?.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>

      <label className="block text-sm font-semibold">
        Doctor
        <select className="input mt-1" value={doctor} onChange={onDoctor} required disabled={!dept}>
          <option value="">{dept ? (doctors.length ? "Select a doctor…" : "No doctors in this department") : "Choose a department first"}</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>

      <label className="block text-sm font-semibold">
        Date
        <input className="input mt-1" type="date" min={localDateStr()} value={date} onChange={onDate} required />
      </label>

      {doctor && date && (
        <fieldset>
          <legend className="text-sm font-semibold">Time</legend>
          {slots.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Loading times…</p>
          ) : (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s) => (
                <button
                  type="button"
                  key={s.time}
                  disabled={s.booked}
                  onClick={() => setTime(s.time)}
                  aria-pressed={time === s.time}
                  className={`rounded-lg border px-2 py-2 text-sm font-semibold transition ${
                    s.booked
                      ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                      : time === s.time
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-slate-300 bg-white hover:border-violet-500"
                  }`}
                >
                  {s.time}
                </button>
              ))}
            </div>
          )}
        </fieldset>
      )}

      <label className="block text-sm font-semibold">
        Reason for visit (optional)
        <input className="input mt-1" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>

      {error && <p className="rounded-lg bg-pink-100 px-3 py-2 text-sm text-pink-700" role="alert">{error}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? "Booking…" : "Confirm appointment"}</button>
    </form>
  );
}
