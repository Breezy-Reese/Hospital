const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const crud = require("../controllers/crud");
const auth = require("../controllers/authController");
const { getDashboard } = require("../controllers/dashboardController");

const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Department = require("../models/Department");
const Appointment = require("../models/Appointment");
const Bed = require("../models/Bed");
const Medicine = require("../models/Medicine");

// Auth
router.post("/auth/register", auth.register);
router.post("/auth/login", auth.login);
router.get("/auth/me", protect, auth.me);

// Dashboard
router.get("/dashboard", protect, getDashboard);

// Resource router helper: all roles can read, only listed roles can write
const resource = (path, Model, opts, writers = ["admin"]) => {
  const c = crud(Model, opts);
  router.get(`/${path}`, protect, c.list);
  router.get(`/${path}/:id`, protect, c.get);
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
