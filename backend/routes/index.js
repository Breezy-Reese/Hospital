const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const crud = require("../controllers/crud");
const auth = require("../controllers/authController");
const pub = require("../controllers/publicController");
const portal = require("../controllers/portalController");
const { getDashboard } = require("../controllers/dashboardController");

const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Department = require("../models/Department");
const Appointment = require("../models/Appointment");
const Bed = require("../models/Bed");
const Medicine = require("../models/Medicine");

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

/* ---------- 2. Patient portal (role: patient) ---------- */
router.get("/portal/me", ...patientOnly, portal.getMe);
router.put("/portal/me", ...patientOnly, portal.updateMe);
router.get("/portal/appointments", ...patientOnly, portal.listAppointments);
router.post("/portal/appointments", ...patientOnly, portal.book);
router.patch("/portal/appointments/:id/cancel", ...patientOnly, portal.cancel);

/* ---------- 3. Staff / admin ---------- */
router.get("/dashboard", ...staff, getDashboard);

const resource = (path, Model, opts, writers = ["admin"]) => {
  const c = crud(Model, opts);
  router.get(`/${path}`, ...staff, c.list);
  router.get(`/${path}/:id`, ...staff, c.get);
  router.post(`/${path}`, protect, authorize(...writers), c.create);
  router.put(`/${path}/:id`, protect, authorize(...writers), c.update);
  router.delete(`/${path}/:id`, protect, authorize("admin"), c.remove);
};

resource("patients", Patient, { populate: ["department"] }, ["admin", "receptionist", "nurse", "doctor"]);
resource("doctors", Doctor, { populate: ["department"] });
resource("departments", Department);
resource(
  "appointments",
  Appointment,
  { populate: ["patient", "doctor", "department"], searchFields: ["notes"] },
  ["admin", "receptionist", "doctor"]
);
resource("beds", Bed, { populate: ["patient"], searchFields: ["ward", "number"] }, ["admin", "nurse"]);
resource("medicines", Medicine, {}, ["admin", "pharmacist"]);

module.exports = router;
