// Beds stay in step with admissions:
//   assigning a patient  -> bed becomes occupied, patient is marked admitted
//   clearing the patient -> bed becomes available (or maintenance), patient is marked discharged
//   discharging/deleting a patient elsewhere -> their bed is freed (see the two middlewares below)
const mongoose = require("mongoose");
const Bed = require("../models/Bed");
const Patient = require("../models/Patient");

const populated = (q) => q.populate("patient", "name");
const STATUSES = ["available", "occupied", "maintenance"];

// A patient counts as admitted exactly while some bed holds them.
async function syncAdmission(patientId) {
  if (!patientId) return;
  const has = await Bed.exists({ patient: patientId });
  await Patient.updateOne({ _id: patientId }, { admitted: Boolean(has) });
}

// Decide the final { status, patient } from the request and the bed's current state.
async function resolve(body, current) {
  const patient = body.patient !== undefined ? body.patient || null : current ? current.patient : null;
  let status = body.status !== undefined ? body.status : current ? current.status : "available";
  const releasing = Boolean(current && current.patient && body.patient !== undefined && !body.patient);

  if (!STATUSES.includes(status)) return { error: "Invalid bed status" };
  if (patient) {
    if (!mongoose.isValidObjectId(patient) || !(await Patient.exists({ _id: patient }))) {
      return { error: "Choose a valid patient" };
    }
    status = "occupied"; // a patient in the bed always means occupied
  } else if (releasing) {
    status = status === "maintenance" ? "maintenance" : "available";
  } else if (status === "occupied") {
    return { error: "Choose the patient who is using this bed" };
  }
  return { status, patient: patient ? String(patient) : null };
}

const alreadyInBed = (patientId, exceptBedId) =>
  Bed.findOne({ patient: patientId, ...(exceptBedId ? { _id: { $ne: exceptBedId } } : {}) });

exports.create = async (req, res, next) => {
  try {
    const ward = String(req.body.ward || "").trim();
    const number = String(req.body.number || "").trim();
    if (!ward || !number) return res.status(400).json({ message: "Ward and bed number are required" });
    const r = await resolve(req.body, null);
    if (r.error) return res.status(400).json({ message: r.error });
    if (r.patient) {
      const other = await alreadyInBed(r.patient);
      if (other) return res.status(409).json({ message: `That patient already has bed ${other.number} in ${other.ward}` });
    }
    const bed = await Bed.create({ ward, number, status: r.status, patient: r.patient });
    await syncAdmission(r.patient);
    res.status(201).json(await populated(Bed.findById(bed._id)));
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const bed = await Bed.findById(req.params.id);
    if (!bed) return res.status(404).json({ message: "Not found" });

    const r = await resolve(req.body, bed);
    if (r.error) return res.status(400).json({ message: r.error });
    if (r.patient) {
      const other = await alreadyInBed(r.patient, bed._id);
      if (other) return res.status(409).json({ message: `That patient already has bed ${other.number} in ${other.ward}` });
    }

    const previous = bed.patient ? String(bed.patient) : null;
    if (req.body.ward !== undefined && String(req.body.ward).trim()) bed.ward = String(req.body.ward).trim();
    if (req.body.number !== undefined && String(req.body.number).trim()) bed.number = String(req.body.number).trim();
    bed.status = r.status;
    bed.patient = r.patient;
    await bed.save();

    await syncAdmission(r.patient);
    if (previous && previous !== r.patient) await syncAdmission(previous);
    res.json(await populated(Bed.findById(bed._id)));
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const bed = await Bed.findById(req.params.id);
    if (!bed) return res.status(404).json({ message: "Not found" });
    const previous = bed.patient ? String(bed.patient) : null;
    await bed.deleteOne();
    await syncAdmission(previous);
    res.json({ message: "Deleted" });
  } catch (e) {
    next(e);
  }
};

const free = (patientId) =>
  Bed.updateMany({ patient: patientId }, { $set: { status: "available", patient: null } });

// Unticking "admitted" on a patient frees their bed
exports.releaseBedsOnDischarge = async (req, res, next) => {
  try {
    if (req.body.admitted === false && mongoose.isValidObjectId(req.params.id)) await free(req.params.id);
    next();
  } catch (e) {
    next(e);
  }
};

// Deleting a patient frees their bed
exports.releaseBedsOnDelete = async (req, res, next) => {
  try {
    if (mongoose.isValidObjectId(req.params.id)) await free(req.params.id);
    next();
  } catch (e) {
    next(e);
  }
};
