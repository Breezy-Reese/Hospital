const mongoose = require("mongoose");

module.exports = mongoose.model(
  "LabReport",
  new mongoose.Schema(
    {
      patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
      doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true }, // who requested it
      testName: { type: String, required: true, trim: true, maxlength: 200 },
      status: { type: String, enum: ["requested", "in_progress", "completed"], default: "requested" },
      requestedDate: { type: Date, default: Date.now },
      resultDate: Date,
      result: { type: String, maxlength: 2000 },
      notes: { type: String, maxlength: 1000 },
    },
    { timestamps: true }
  )
);
