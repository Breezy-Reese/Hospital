require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Department = require("./models/Department");
const Doctor = require("./models/Doctor");
const Patient = require("./models/Patient");
const Appointment = require("./models/Appointment");
const Bed = require("./models/Bed");
const Medicine = require("./models/Medicine");

const pick = (a) => a[Math.floor(Math.random() * a.length)];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Department, Doctor, Patient, Appointment, Bed, Medicine].map((m) => m.deleteMany()));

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

  // 120 beds, ~75% occupied
  const beds = [];
  for (let i = 1; i <= 120; i++) {
    beds.push({
      ward: `Ward ${Math.ceil(i / 20)}`,
      number: String(i).padStart(3, "0"),
      status: i <= 90 ? "occupied" : "available",
    });
  }
  await Bed.insertMany(beds);

  // Patients spread across departments + last 7 days for the trend line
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

  await Medicine.insertMany([
    { name: "Paracetamol 500mg", stock: 340, price: 5 },
    { name: "Amoxicillin 250mg", stock: 18, price: 12 },
    { name: "Ibuprofen 400mg", stock: 220, price: 8 },
  ]);

  console.log("Seeded. Login: admin@hospital.com / admin123");
  process.exit(0);
})();
