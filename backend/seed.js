require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Department = require("./models/Department");
const Doctor = require("./models/Doctor");
const Patient = require("./models/Patient");
const Appointment = require("./models/Appointment");
const Bed = require("./models/Bed");
const Medicine = require("./models/Medicine");
const Record = require("./models/Record");
const LabReport = require("./models/LabReport");
const Invoice = require("./models/Invoice");
const Counter = require("./models/Counter");
const Inventory = require("./models/Inventory");
const Setting = require("./models/Setting");

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const at = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(12, 0, 0, 0);
  return d;
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  // WARNING: this wipes these collections. Don't run it on data you want to keep.
  await Promise.all([User, Department, Doctor, Patient, Appointment, Bed, Medicine, Record, LabReport, Invoice, Counter, Inventory, Setting].map((m) => m.deleteMany()));

  await User.create({ name: "Admin", email: "admin@hospital.com", password: "admin123", role: "admin" });

  const depts = await Department.insertMany(
    ["General Medicine", "Cardiology", "Orthopedics", "Pediatrics", "Gynecology"].map((name) => ({ name }))
  );
  const byName = Object.fromEntries(depts.map((d) => [d.name, d]));

  const doctors = await Doctor.insertMany([
    { name: "Dr. A. Verma", department: byName["Cardiology"]._id },
    { name: "Dr. S. Khan", department: byName["Gynecology"]._id },
    { name: "Dr. R. Mehta", department: byName["Orthopedics"]._id },
    { name: "Dr. P. Rao", department: byName["Pediatrics"]._id },
    { name: "Dr. L. Otieno", department: byName["General Medicine"]._id },
  ]);

  const beds = [];
  for (let i = 1; i <= 120; i++) {
    beds.push({
      ward: `Ward ${Math.ceil(i / 20)}`,
      number: String(i).padStart(3, "0"),
      status: i <= 90 ? "occupied" : "available",
    });
  }
  await Bed.insertMany(beds);

  const deptWeights = [["General Medicine", 64], ["Cardiology", 42], ["Orthopedics", 36], ["Pediatrics", 28], ["Gynecology", 21]];
  const patients = [];
  for (const [name, n] of deptWeights) {
    for (let i = 0; i < n; i++) {
      const created = new Date();
      created.setDate(created.getDate() - Math.floor(Math.random() * 7));
      patients.push({
        name: `Patient ${patients.length + 1}`,
        age: 1 + Math.floor(Math.random() * 85),
        gender: pick(["male", "female"]),
        department: byName[name]._id,
        admitted: Math.random() > 0.5,
        createdAt: created,
      });
    }
  }
  const savedPatients = await Patient.insertMany(patients);

  const today = new Date();
  const slots = ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"];
  const statuses = ["completed", "in_progress", "scheduled", "scheduled", "completed", "cancelled"];
  await Appointment.insertMany(
    slots.map((time, i) => {
      const doc = doctors[i % doctors.length];
      return {
        patient: savedPatients[i]._id,
        doctor: doc._id,
        department: doc.department,
        date: today,
        time,
        status: statuses[i],
      };
    })
  );

  // Demo patient account for the patient portal
  const demo = await Patient.create({
    name: "Demo Patient", email: "patient@hospital.com", phone: "0700000000",
    age: 30, gender: "female", department: byName["General Medicine"]._id,
  });
  await User.create({
    name: "Demo Patient", email: "patient@hospital.com", password: "patient123",
    role: "patient", patient: demo._id,
  });
  await Appointment.insertMany([
    { patient: demo._id, doctor: doctors[4]._id, department: doctors[4].department, date: at(2), time: "10:00 AM", status: "scheduled" },
    { patient: demo._id, doctor: doctors[0]._id, department: doctors[0].department, date: at(-5), time: "02:30 PM", status: "completed" },
  ]);

  await Record.create({
    patient: demo._id, doctor: doctors[0]._id, date: at(-5),
    complaint: "Headaches and dizziness for about a week",
    diagnosis: "Mild hypertension",
    treatment: "Reduce salt, walk 30 minutes daily. Blood pressure re-check in two weeks.",
    prescription: "Amlodipine 5mg - once daily - 30 days",
    followUp: at(9),
  });

  await User.create({
    name: "Dr. A. Verma", email: "doctor@hospital.com", password: "doctor123",
    role: "doctor", doctor: doctors[0]._id,
  });

  await Inventory.insertMany([
    { name: "Surgical gloves (medium)", category: "medical_supplies", quantity: 40, unit: "boxes", reorderLevel: 20, location: "Store A" },
    { name: "Syringes 5ml", category: "medical_supplies", quantity: 8, unit: "boxes", reorderLevel: 15, location: "Store A" },
    { name: "Wheelchair", category: "equipment", quantity: 6, unit: "pcs", reorderLevel: 2, location: "Ward 1" },
    { name: "Hand sanitiser 500ml", category: "cleaning", quantity: 55, unit: "bottles", reorderLevel: 20 },
  ]);

  await Counter.create({ _id: "invoice", seq: 2 });
  await Invoice.create({
    invoiceNumber: "INV-00001", patient: demo._id,
    items: [
      { description: "Consultation - Cardiology", quantity: 1, unitPrice: 1500 },
      { description: "Full blood count", quantity: 1, unitPrice: 800 },
    ],
    payments: [{ amount: 2300, method: "mpesa", reference: "DEMO123", date: at(-5) }],
  });
  await Invoice.create({
    invoiceNumber: "INV-00002", patient: demo._id, discount: 200,
    items: [
      { description: "Lipid profile", quantity: 1, unitPrice: 1200 },
      { description: "Follow-up consultation", quantity: 1, unitPrice: 1000 },
    ],
    payments: [{ amount: 500, method: "cash", date: at(-1) }],
  });

  await LabReport.insertMany([
    {
      patient: demo._id, doctor: doctors[0]._id, testName: "Full blood count", status: "completed",
      requestedDate: at(-5), resultDate: at(-4),
      result: "Haemoglobin 13.2 g/dL\nWhite cells 6.1 x10^9/L\nPlatelets 240 x10^9/L",
      notes: "All values within the normal range.",
    },
    { patient: demo._id, doctor: doctors[0]._id, testName: "Lipid profile", status: "requested", requestedDate: at(-1) },
  ]);

  await Medicine.insertMany([
    { name: "Paracetamol 500mg", stock: 340, price: 5 },
    { name: "Amoxicillin 250mg", stock: 18, price: 12 },
    { name: "Ibuprofen 400mg", stock: 220, price: 8 },
  ]);

  console.log("Seeded.\n  Staff:   admin@hospital.com / admin123\n  Doctor:  doctor@hospital.com / doctor123\n  Patient: patient@hospital.com / patient123");
  process.exit(0);
})();
