const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Appointment",
  new mongoose.Schema(
    {
      patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
      doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
      department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
      date: { type: Date, required: true },
      time: { type: String, required: true }, // e.g. "10:00 AM"
      status: {
        type: String,
        enum: ["scheduled", "in_progress", "completed", "cancelled"],
        default: "scheduled",
      },
      notes: String,
    },
    { timestamps: true }
  )
);
