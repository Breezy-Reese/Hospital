const mongoose = require("mongoose");

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const itemSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true, maxlength: 200 },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
});

const paymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ["cash", "mpesa", "card", "insurance"], required: true },
  reference: { type: String, maxlength: 100 },
  date: { type: Date, default: Date.now },
  receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    discount: { type: Number, default: 0, min: 0 },
    dueDate: Date,
    notes: { type: String, maxlength: 500 },
    payments: [paymentSchema],

    // Computed on every save, never trusted from the client
    subtotal: Number,
    total: Number,
    paid: Number,
    balance: Number,
    status: { type: String, enum: ["unpaid", "partial", "paid", "void"], default: "unpaid" },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

invoiceSchema.pre("validate", function (next) {
  this.subtotal = round2(this.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0));
  this.total = round2(Math.max(0, this.subtotal - (this.discount || 0)));
  this.paid = round2(this.payments.reduce((s, p) => s + p.amount, 0));
  this.balance = round2(this.total - this.paid);
  if (this.status !== "void") {
    this.status = this.paid <= 0 ? "unpaid" : this.balance <= 0 ? "paid" : "partial";
  }
  next();
});

module.exports = mongoose.model("Invoice", invoiceSchema);
