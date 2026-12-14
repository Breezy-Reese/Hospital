const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Patient",
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true },
      age: Number,
      gender: { type: String, enum: ["male", "female", "other"] },
      phone: String,
      email: { type: String, lowercase: true, trim: true },
      address: String,
      department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
      admitted: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);
