// Turns saved rows into form values and form values into API payloads (used by every list page).
import { localDateStr } from "./dates.js";

// Appointments store times like "10:30 AM"; <input type="time"> works in "10:30" / "14:30".
export const to24 = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t || "");
  if (!m) return t || "";
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};

export const to12 = (t) => {
  const m = /^(\d{2}):(\d{2})$/.exec(t || "");
  if (!m) return t;
  const h = Number(m[1]);
  return `${String(h % 12 || 12).padStart(2, "0")}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};

export function toForm(fields, row) {
  const f = {};
  fields.forEach((fd) => {
    let v = row ? row[fd.name] : undefined;
    if (v && typeof v === "object" && v._id) v = v._id;
    if (fd.type === "date" && v) v = String(v).slice(0, 10);
    if (fd.type === "time12" && v) v = to24(v);
    if (fd.type === "checkbox") v = v === undefined ? Boolean(fd.defaultValue) : Boolean(v);
    if (!row && fd.defaultToday && !v) v = localDateStr();
    f[fd.name] = v ?? (fd.type === "checkbox" ? false : "");
  });
  return f;
}

export function toPayload(fields, form, editing = false) {
  const p = {};
  fields.forEach((fd) => {
    let v = form[fd.name];
    if (v === "" || v == null) {
      // While editing, emptying an optional field must really clear it (e.g. take a patient out of a bed),
      // otherwise the old value silently comes back. Fixed-choice fields, numbers, passwords and
      // checkboxes can't be "cleared", so those are left out.
      const clearable = editing && !fd.options && !["number", "password", "checkbox"].includes(fd.type);
      if (clearable) p[fd.name] = null;
      return;
    }
    if (fd.type === "number") v = Number(v);
    if (fd.type === "time12") v = to12(v);
    p[fd.name] = v;
  });
  return p;
}
