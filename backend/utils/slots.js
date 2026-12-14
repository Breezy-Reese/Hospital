// Bookable times (30 min each, lunch break 1-2 PM). Format matches what the staff form stores.
const SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:00 PM", "12:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM",
  "04:00 PM", "04:30 PM",
];

const pad = (n) => String(n).padStart(2, "0");
const localDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isDateStr = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());
const dayRange = (s) => ({ start: new Date(`${s}T00:00:00`), end: new Date(`${s}T23:59:59.999`) });
const noon = (s) => new Date(`${s}T12:00:00`);

const toMinutes = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t || "");
  if (!m) return 0;
  return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
};

module.exports = { SLOTS, localDateStr, isDateStr, dayRange, noon, toMinutes };
