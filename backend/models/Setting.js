const mongoose = require("mongoose");

// One document (_id "hospital") holding the details shown on the public site.
module.exports = mongoose.model(
  "Setting",
  new mongoose.Schema(
    {
      _id: String,
      name: { type: String, trim: true, maxlength: 100 },
      phone: { type: String, trim: true, maxlength: 50 },
      emergency: { type: String, trim: true, maxlength: 50 },
      address: { type: String, trim: true, maxlength: 200 },
      hours: [{ type: String, trim: true, maxlength: 100 }],
    },
    { timestamps: true }
  )
);
