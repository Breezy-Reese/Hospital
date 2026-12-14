const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Patient",
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      age: Number,
      gender: { type: String, enum: ["male", "female", "other"] },
      phone: String,
      address: String,
      department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
      admitted: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);
