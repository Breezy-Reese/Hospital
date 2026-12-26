const mongoose = require("mongoose");

// Simple atomic counters (used for invoice numbers)
module.exports = mongoose.model(
  "Counter",
  new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } })
);
