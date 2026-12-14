const pad = (n) => String(n).padStart(2, "0");

export const localDateStr = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—";

export const toMinutes = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t || "");
  if (!m) return 0;
  return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
};

// Upcoming = still active and on/after today (local time)
export const isUpcoming = (a) =>
  ["scheduled", "in_progress"].includes(a.status) && localDateStr(new Date(a.date)) >= localDateStr();
