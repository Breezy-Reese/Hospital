const mongoose = require("mongoose");

// General hospital stock (gloves, syringes, equipment...). Medicines live in Pharmacy.
module.exports = mongoose.model(
  "Inventory",
  new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 150 },
      category: {
        type: String,
        enum: ["medical_supplies", "equipment", "consumables", "cleaning", "other"],
        default: "medical_supplies",
      },
      quantity: { type: Number, default: 0, min: 0 },
      unit: { type: String, trim: true, maxlength: 30 }, // e.g. boxes, pcs, bottles
      reorderLevel: { type: Number, default: 10, min: 0 },
      supplier: { type: String, trim: true, maxlength: 150 },
      location: { type: String, trim: true, maxlength: 100 },
    },
    { timestamps: true }
  )
);
