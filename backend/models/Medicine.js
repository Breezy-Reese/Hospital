const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Medicine",
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      stock: { type: Number, default: 0 },
      reorderLevel: { type: Number, default: 20 },
      price: { type: Number, default: 0 },
    },
    { timestamps: true }
  )
);
