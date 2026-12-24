const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Record",
  new mongoose.Schema(
    {
      patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
      doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
      date: { type: Date, required: true, default: Date.now },
      complaint: { type: String, maxlength: 1000 },     // reason for the visit
      diagnosis: { type: String, required: true, maxlength: 2000 },
      treatment: { type: String, maxlength: 2000 },     // treatment / doctor's notes
      prescription: { type: String, maxlength: 2000 },  // one medicine per line
      followUp: Date,
    },
    { timestamps: true }
  )
);
