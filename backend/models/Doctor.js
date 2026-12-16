const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Doctor",
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
      phone: String,
      email: String,
      photo: String, // optional image URL shown on the public site
      status: { type: String, enum: ["active", "on_leave", "inactive"], default: "active" },
    },
    { timestamps: true }
  )
);
