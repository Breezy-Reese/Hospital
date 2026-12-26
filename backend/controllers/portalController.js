// Patient-only endpoints. Every query is pinned to req.user.patient, so a patient can
// never read or change anyone else's data.
const mongoose = require("mongoose");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Record = require("../models/Record");
const LabReport = require("../models/LabReport");
const Invoice = require("../models/Invoice");
const { SLOTS, localDateStr, isDateStr, dayRange, noon, toMinutes } = require("../utils/slots");

const own = (fn) => async (req, res, next) => {
  if (!req.user.patient) return res.status(403).json({ message: "No patient record is linked to this account" });
  return fn(req, res, next);
};

exports.getMe = own(async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.user.patient);
    if (!patient) return res.status(404).json({ message: "Patient record not found" });
    res.json(patient);
  } catch (e) {
    next(e);
  }
});

const EDITABLE = ["name", "age", "gender", "phone", "email", "address"];
exports.updateMe = own(async (req, res, next) => {
  try {
    const update = {};
    EDITABLE.forEach((k) => {
      if (req.body[k] !== undefined && req.body[k] !== "") update[k] = req.body[k];
    });
    const patient = await Patient.findByIdAndUpdate(req.user.patient, update, { new: true, runValidators: true });
    res.json(patient);
  } catch (e) {
    next(e);
  }
});

exports.listAppointments = own(async (req, res, next) => {
  try {
    const items = await Appointment.find({ patient: req.user.patient })
      .populate("doctor", "name")
      .populate("department", "name");
    items.sort((a, b) => new Date(b.date) - new Date(a.date) || toMinutes(b.time) - toMinutes(a.time));
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

exports.book = own(async (req, res, next) => {
  try {
    const { doctor, date, time } = req.body;
    if (!mongoose.isValidObjectId(doctor)) return res.status(400).json({ message: "Choose a doctor" });
    if (!isDateStr(date)) return res.status(400).json({ message: "Choose a valid date" });
    if (date < localDateStr()) return res.status(400).json({ message: "You can't book a date in the past" });
    if (!SLOTS.includes(time)) return res.status(400).json({ message: "Choose one of the available times" });

    const doc = await Doctor.findOne({ _id: doctor, status: "active" });
    if (!doc) return res.status(400).json({ message: "That doctor isn't available" });

    const { start, end } = dayRange(date);
    const clash = await Appointment.findOne({
      doctor: doc._id, time, date: { $gte: start, $lte: end }, status: { $ne: "cancelled" },
    });
    if (clash) return res.status(409).json({ message: "That time was just taken. Pick another slot." });

    const appt = await Appointment.create({
      patient: req.user.patient,
      doctor: doc._id,
      department: doc.department,
      date: noon(date),
      time,
      status: "scheduled",
      notes: String(req.body.notes || "").slice(0, 300),
    });
    res.status(201).json(appt);
  } catch (e) {
    next(e);
  }
});

exports.cancel = own(async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const appt = await Appointment.findOne({ _id: req.params.id, patient: req.user.patient });
    if (!appt) return res.status(404).json({ message: "Appointment not found" });
    if (appt.status !== "scheduled") {
      return res.status(400).json({ message: "Only scheduled appointments can be cancelled" });
    }
    appt.status = "cancelled";
    await appt.save();
    res.json(appt);
  } catch (e) {
    next(e);
  }
});

exports.listRecords = own(async (req, res, next) => {
  try {
    const items = await Record.find({ patient: req.user.patient })
      .populate("doctor", "name")
      .sort({ date: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

// Patients only see finished results, never tests that are still being processed.
exports.listLabReports = own(async (req, res, next) => {
  try {
    const items = await LabReport.find({ patient: req.user.patient, status: "completed" })
      .populate("doctor", "name")
      .sort({ resultDate: -1, requestedDate: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

// Own invoices only. Void invoices are hidden, and which staff member took a payment is not exposed.
exports.listInvoices = own(async (req, res, next) => {
  try {
    const items = await Invoice.find({ patient: req.user.patient, status: { $ne: "void" } })
      .select("-payments.receivedBy -createdBy")
      .sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});
