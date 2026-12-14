const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Bed",
  new mongoose.Schema(
    {
      ward: { type: String, required: true },
      number: { type: String, required: true },
      status: { type: String, enum: ["available", "occupied", "maintenance"], default: "available" },
      patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", default: null },
    },
    { timestamps: true }
  )
);
