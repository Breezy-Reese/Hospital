// Hospital details for the public site: saved settings win, the .env values are the fallback.
const Setting = require("../models/Setting");

const fromEnv = () => ({
  name: process.env.HOSPITAL_NAME || "Hospital",
  phone: process.env.HOSPITAL_PHONE || "",
  emergency: process.env.HOSPITAL_EMERGENCY || "",
  address: process.env.HOSPITAL_ADDRESS || "",
  hours: (process.env.HOSPITAL_HOURS || "Mon-Fri 8:00 AM - 5:00 PM|Sat 9:00 AM - 1:00 PM|Emergency 24 hours")
    .split("|").map((s) => s.trim()).filter(Boolean),
});

exports.fromEnv = fromEnv;

exports.getHospital = async () => {
  const base = fromEnv();
  const s = await Setting.findById("hospital").lean();
  if (!s) return base;
  const pick = (k) => (s[k] !== undefined && s[k] !== null ? s[k] : base[k]);
  return {
    name: s.name || base.name, // a hospital always has a name
    phone: pick("phone"),
    emergency: pick("emergency"),
    address: pick("address"),
    hours: Array.isArray(s.hours) ? s.hours : base.hours,
  };
};
