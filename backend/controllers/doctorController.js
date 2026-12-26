// Endpoints for a signed-in doctor with a linked doctor profile.
const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const LabReport = require("../models/LabReport");
const { localDateStr, dayRange, toMinutes } = require("../utils/slots");

const NOT_LINKED = "This account isn't linked to a doctor profile yet. Ask an administrator to link it.";
const LINK_BROKEN = "The doctor profile linked to this account no longer exists. Ask an administrator to link it again.";

exports.overview = async (req, res, next) => {
  try {
    const docId = req.user.doctor;
    if (!docId) return res.status(400).json({ message: NOT_LINKED });

    const { start, end } = dayRange(localDateStr());
    const weekEnd = new Date(end.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [doctor, today, upcomingCount, pendingLabs] = await Promise.all([
      Doctor.findById(docId).populate("department", "name"),
      Appointment.find({ doctor: docId, date: { $gte: start, $lte: end } })
        .populate("patient", "name age gender")
        .populate("department", "name"),
      Appointment.countDocuments({ doctor: docId, status: "scheduled", date: { $gt: end, $lte: weekEnd } }),
      LabReport.find({ doctor: docId, status: { $in: ["requested", "in_progress"] } })
        .populate("patient", "name")
        .sort({ requestedDate: 1 })
        .limit(10),
    ]);
    if (!doctor) return res.status(400).json({ message: LINK_BROKEN });

    today.sort((a, b) => toMinutes(a.time) - toMinutes(b.time));

    res.json({
      doctor: { name: doctor.name, department: doctor.department?.name || "" },
      today: today.map((a) => ({
        id: a._id,
        time: a.time,
        status: a.status,
        notes: a.notes || "",
        department: a.department?.name || "",
        patient: a.patient ? { name: a.patient.name, age: a.patient.age, gender: a.patient.gender } : null,
      })),
      upcomingCount,
      pendingLabs: pendingLabs.map((l) => ({
        id: l._id, testName: l.testName, status: l.status, requestedDate: l.requestedDate, patient: l.patient?.name,
      })),
    });
  } catch (e) {
    next(e);
  }
};

// Move one of the doctor's own appointments along: scheduled -> in progress -> completed
exports.setAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["scheduled", "in_progress", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    if (!req.user.doctor) return res.status(400).json({ message: NOT_LINKED });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });

    const appt = await Appointment.findOne({ _id: req.params.id, doctor: req.user.doctor });
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
    appt.status = status;
    await appt.save();
    res.json({ id: appt._id, status: appt.status });
  } catch (e) {
    next(e);
  }
};
