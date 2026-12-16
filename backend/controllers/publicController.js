// Public, no-login endpoints. They return NO personal data: only counts, names of
// departments/doctors and which time slots are taken.
const mongoose = require("mongoose");
const Department = require("../models/Department");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Bed = require("../models/Bed");
const { SLOTS, localDateStr, isDateStr, dayRange } = require("../utils/slots");

const hospitalInfo = () => ({
  name: process.env.HOSPITAL_NAME || "Hospital",
  phone: process.env.HOSPITAL_PHONE || "",
  emergency: process.env.HOSPITAL_EMERGENCY || "",
  address: process.env.HOSPITAL_ADDRESS || "",
  hours: (process.env.HOSPITAL_HOURS || "Mon-Fri 8:00 AM - 5:00 PM|Sat 9:00 AM - 1:00 PM|Emergency 24 hours")
    .split("|").map((s) => s.trim()).filter(Boolean),
});

exports.overview = async (req, res, next) => {
  try {
    const { start, end } = dayRange(localDateStr());
    const [departments, doctors, apptAgg, bedsAvailable] = await Promise.all([
      Department.find().sort({ name: 1 }).lean(),
      Doctor.find({ status: "active" }).populate("department", "name").sort({ name: 1 }).lean(),
      Appointment.aggregate([
        { $match: { date: { $gte: start, $lte: end }, status: { $in: ["scheduled", "in_progress"] } } },
        { $group: { _id: "$department", count: { $sum: 1 } } },
      ]),
      Bed.countDocuments({ status: "available" }),
    ]);

    const apptByDept = Object.fromEntries(apptAgg.map((a) => [String(a._id), a.count]));
    const docsByDept = {};
    doctors.forEach((d) => {
      const k = String(d.department?._id);
      docsByDept[k] = (docsByDept[k] || 0) + 1;
    });

    res.json({
      hospital: hospitalInfo(),
      stats: { doctors: doctors.length, bedsAvailable },
      departments: departments.map((d) => {
        const id = String(d._id);
        const docs = docsByDept[id] || 0;
        const booked = apptByDept[id] || 0;
        // Real capacity: every active doctor offers SLOTS.length bookable slots a day.
        const slotsTotal = docs * SLOTS.length;
        return {
          id: d._id,
          name: d.name,
          description: d.description || "",
          doctors: docs,
          appointmentsToday: booked,
          slotsTotal,
          slotsOpen: Math.max(0, slotsTotal - booked),
        };
      }),
      doctors: doctors.map((d) => ({
        id: d._id,
        name: d.name,
        photo: d.photo || "",
        department: d.department ? { id: d.department._id, name: d.department.name } : null,
      })),
    });
  } catch (e) {
    next(e);
  }
};

// Which slots are free for a doctor on a date. Never reveals who booked them.
exports.bookedSlots = async (req, res, next) => {
  try {
    const { doctor, date } = req.query;
    if (!mongoose.isValidObjectId(doctor) || !isDateStr(date)) {
      return res.status(400).json({ message: "A doctor and a valid date are required" });
    }
    const { start, end } = dayRange(date);
    const taken = await Appointment.find({
      doctor, date: { $gte: start, $lte: end }, status: { $ne: "cancelled" },
    }).select("time");
    const takenSet = new Set(taken.map((a) => a.time));
    res.json({ slots: SLOTS.map((time) => ({ time, booked: takenSet.has(time) })) });
  } catch (e) {
    next(e);
  }
};
