const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const crud = require("../controllers/crud");
const auth = require("../controllers/authController");
const pub = require("../controllers/publicController");
const portal = require("../controllers/portalController");
const staffUsers = require("../controllers/staffController");
const billingCtl = require("../controllers/billingController");
const doctorCtl = require("../controllers/doctorController");
const reportsCtl = require("../controllers/reportsController");
const settingsCtl = require("../controllers/settingsController");
const bedCtl = require("../controllers/bedController");
const Inventory = require("../models/Inventory");
const { ownDoctorScope, forceOwnDoctor, ownOnly } = require("../middleware/doctorScope");
const { getDashboard } = require("../controllers/dashboardController");

const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Department = require("../models/Department");
const Appointment = require("../models/Appointment");
const Bed = require("../models/Bed");
const Medicine = require("../models/Medicine");
const Record = require("../models/Record");
const LabReport = require("../models/LabReport");

const STAFF = ["admin", "doctor", "nurse", "receptionist", "pharmacist"];
const staff = [protect, authorize(...STAFF)];
const patientOnly = [protect, authorize("patient")];

/* ---------- 1. Public (no login) ---------- */
router.get("/public/overview", pub.overview);
router.get("/public/booked-slots", pub.bookedSlots);

/* ---------- Auth ---------- */
router.post("/auth/login", auth.login);
router.post("/auth/register-patient", auth.registerPatient);
router.post("/auth/register", protect, authorize("admin"), auth.register); // create staff accounts
router.get("/auth/me", protect, auth.me);
router.put("/account", protect, auth.updateAccount); // own name / password

/* ---------- 2. Patient portal (role: patient) ---------- */
router.get("/portal/me", ...patientOnly, portal.getMe);
router.put("/portal/me", ...patientOnly, portal.updateMe);
router.get("/portal/appointments", ...patientOnly, portal.listAppointments);
router.get("/portal/records", ...patientOnly, portal.listRecords);
router.get("/portal/lab-reports", ...patientOnly, portal.listLabReports);
router.get("/portal/invoices", ...patientOnly, portal.listInvoices);
router.post("/portal/appointments", ...patientOnly, portal.book);
router.patch("/portal/appointments/:id/cancel", ...patientOnly, portal.cancel);

/* ---------- 3. Staff / admin ---------- */
router.get("/dashboard", ...staff, getDashboard);

// Doctor workspace (doctor accounts only)
router.get("/doctor/overview", protect, authorize("doctor"), doctorCtl.overview);
router.patch("/doctor/appointments/:id/status", protect, authorize("doctor"), doctorCtl.setAppointmentStatus);

// Billing: admin and receptionist (voiding is admin only)
const billing = [protect, authorize("admin", "receptionist")];
router.get("/invoices/summary", ...billing, billingCtl.summary);
router.get("/invoices", ...billing, billingCtl.list);
router.get("/invoices/:id", ...billing, billingCtl.get);
router.post("/invoices", ...billing, billingCtl.create);
router.put("/invoices/:id", ...billing, billingCtl.update);
router.post("/invoices/:id/payments", ...billing, billingCtl.addPayment);
router.post("/invoices/:id/void", protect, authorize("admin"), billingCtl.voidInvoice);

// Reports and hospital settings: admin only
router.get("/reports", protect, authorize("admin"), reportsCtl.overview);
router.get("/reports/payments", protect, authorize("admin"), reportsCtl.payments);
router.get("/settings/hospital", protect, authorize("admin"), settingsCtl.getHospital);
router.put("/settings/hospital", protect, authorize("admin"), settingsCtl.updateHospital);

// Staff login accounts: admin only
router.get("/users", protect, authorize("admin"), staffUsers.list);
router.post("/users", protect, authorize("admin"), staffUsers.create);
router.put("/users/:id", protect, authorize("admin"), staffUsers.update);
router.delete("/users/:id", protect, authorize("admin"), staffUsers.remove);

const resource = (path, Model, opts, writers = ["admin"], readers = STAFF, hooks = {}) => {
  const c = { ...crud(Model, opts), ...(hooks.handlers || {}) }; // handlers: custom create/update/remove
  router.get(`/${path}`, protect, authorize(...readers), ...(hooks.list || []), c.list);
  router.get(`/${path}/:id`, protect, authorize(...readers), c.get);
  router.post(`/${path}`, protect, authorize(...writers), ...(hooks.post || []), c.create);
  router.put(`/${path}/:id`, protect, authorize(...writers), ...(hooks.put || []), c.update);
  router.delete(`/${path}/:id`, protect, authorize("admin"), ...(hooks.del || []), c.remove);
};

resource("patients", Patient, { populate: ["department"] }, ["admin", "receptionist", "nurse", "doctor"], STAFF, {
  put: [bedCtl.releaseBedsOnDischarge],
  del: [bedCtl.releaseBedsOnDelete],
});
resource("doctors", Doctor, { populate: ["department"] });
resource("departments", Department);
resource(
  "appointments",
  Appointment,
  { populate: ["patient", "doctor", "department"], searchFields: ["notes"] },
  ["admin", "receptionist", "doctor"],
  STAFF,
  { list: [ownDoctorScope] }
);
resource("beds", Bed, { populate: ["patient"], searchFields: ["ward", "number"] }, ["admin", "nurse"], STAFF, {
  handlers: { create: bedCtl.create, update: bedCtl.update, remove: bedCtl.remove },
});
resource("medicines", Medicine, {}, ["admin", "pharmacist"]);
// Clinical data: only admin/doctor/nurse can read, only admin/doctor can write
resource(
  "records",
  Record,
  { populate: ["patient", "doctor"], searchFields: ["diagnosis", "complaint"] },
  ["admin", "doctor"],
  ["admin", "doctor", "nurse"],
  { post: [forceOwnDoctor], put: [ownOnly(Record)] }
);

resource(
  "lab-reports",
  LabReport,
  { populate: ["patient", "doctor"], searchFields: ["testName", "result"] },
  ["admin", "doctor", "nurse"],
  ["admin", "doctor", "nurse"],
  { list: [ownDoctorScope], post: [forceOwnDoctor], put: [ownOnly(LabReport)] }
);

resource(
  "inventory",
  Inventory,
  { searchFields: ["name", "supplier", "location"] },
  ["admin", "pharmacist", "nurse"],
  ["admin", "pharmacist", "nurse", "doctor"]
);

module.exports = router;
