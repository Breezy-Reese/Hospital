// Staff billing: invoices and payments. Money maths is always done here, never trusted from the client.
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const Counter = require("../models/Counter");
const Patient = require("../models/Patient");

const METHODS = ["cash", "mpesa", "card", "insurance"];
const STATUSES = ["unpaid", "partial", "paid", "void"];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const cents = (n) => Math.round(n * 100);

function cleanItems(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return { error: "Add at least one item" };
  const items = [];
  for (const it of raw) {
    const description = String(it.description || "").trim();
    const quantity = Number(it.quantity);
    const unitPrice = Number(it.unitPrice);
    if (!description) return { error: "Every item needs a description" };
    if (!Number.isInteger(quantity) || quantity < 1) return { error: "Quantity must be a whole number, at least 1" };
    if (!Number.isFinite(unitPrice) || unitPrice < 0) return { error: "A price can't be negative" };
    items.push({ description, quantity, unitPrice });
  }
  return { items };
}

function checkTotals(items, discountRaw) {
  const discount = Number(discountRaw) || 0;
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  if (discount < 0 || discount > subtotal) return { error: "The discount must be between 0 and the subtotal" };
  if (cents(subtotal - discount) <= 0) return { error: "The invoice total must be greater than zero" };
  return { discount: round2(discount), total: round2(subtotal - discount) };
}

const populated = (q) => q.populate("patient", "name phone").populate("payments.receivedBy", "name");

exports.summary = async (req, res, next) => {
  try {
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const startMonth = new Date(startToday.getFullYear(), startToday.getMonth(), 1);

    const [out, collected, month] = await Promise.all([
      Invoice.aggregate([
        { $match: { status: { $in: ["unpaid", "partial"] } } },
        { $group: { _id: null, outstanding: { $sum: "$balance" }, count: { $sum: 1 } } },
      ]),
      Invoice.aggregate([
        { $unwind: "$payments" },
        { $match: { "payments.date": { $gte: startToday } } },
        { $group: { _id: null, total: { $sum: "$payments.amount" } } },
      ]),
      Invoice.aggregate([
        { $match: { status: { $ne: "void" }, createdAt: { $gte: startMonth } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
    ]);

    res.json({
      outstanding: out[0]?.outstanding || 0,
      unpaidCount: out[0]?.count || 0,
      collectedToday: collected[0]?.total || 0,
      billedThisMonth: month[0]?.total || 0,
    });
  } catch (e) {
    next(e);
  }
};

exports.list = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const q = {};
    if (STATUSES.includes(status)) q.status = status;
    if (search) {
      const re = new RegExp(esc(String(search)), "i");
      const ids = await Patient.find({ name: re }).distinct("_id");
      q.$or = [{ invoiceNumber: re }, { patient: { $in: ids } }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Invoice.find(q).populate("patient", "name").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Invoice.countDocuments(q),
    ]);
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (e) {
    next(e);
  }
};

exports.get = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const inv = await populated(Invoice.findById(req.params.id));
    if (!inv) return res.status(404).json({ message: "Invoice not found" });
    res.json(inv);
  } catch (e) {
    next(e);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { patient, dueDate, notes } = req.body;
    if (!mongoose.isValidObjectId(patient) || !(await Patient.exists({ _id: patient }))) {
      return res.status(400).json({ message: "Choose a patient" });
    }
    const { items, error } = cleanItems(req.body.items);
    if (error) return res.status(400).json({ message: error });
    const t = checkTotals(items, req.body.discount);
    if (t.error) return res.status(400).json({ message: t.error });

    const counter = await Counter.findOneAndUpdate({ _id: "invoice" }, { $inc: { seq: 1 } }, { new: true, upsert: true });
    const inv = await Invoice.create({
      invoiceNumber: `INV-${String(counter.seq).padStart(5, "0")}`,
      patient,
      items,
      discount: t.discount,
      dueDate: dueDate || undefined,
      notes: String(notes || "").slice(0, 500),
      createdBy: req.user._id,
    });
    res.status(201).json(await inv.populate("patient", "name"));
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const inv = await Invoice.findById(req.params.id);
    if (!inv) return res.status(404).json({ message: "Invoice not found" });
    if (inv.status === "void") return res.status(400).json({ message: "A void invoice can't be edited" });

    const { items, error } = cleanItems(req.body.items);
    if (error) return res.status(400).json({ message: error });
    const t = checkTotals(items, req.body.discount);
    if (t.error) return res.status(400).json({ message: t.error });
    if (cents(t.total) < cents(inv.paid)) {
      return res.status(400).json({ message: "The total can't be lower than what has already been paid" });
    }

    inv.items = items;
    inv.discount = t.discount;
    inv.dueDate = req.body.dueDate || undefined;
    inv.notes = String(req.body.notes || "").slice(0, 500);
    await inv.save();
    res.json(await populated(Invoice.findById(inv._id)));
  } catch (e) {
    next(e);
  }
};

exports.addPayment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const amount = Number(req.body.amount);
    const { method } = req.body;
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: "Enter a payment amount" });
    if (!METHODS.includes(method)) return res.status(400).json({ message: "Choose how the patient paid" });

    const inv = await Invoice.findById(req.params.id);
    if (!inv) return res.status(404).json({ message: "Invoice not found" });
    if (inv.status === "void") return res.status(400).json({ message: "This invoice is void" });
    if (cents(amount) > cents(inv.balance)) {
      return res.status(400).json({ message: `That is more than the balance of KES ${inv.balance}` });
    }

    inv.payments.push({
      amount: round2(amount),
      method,
      reference: String(req.body.reference || "").slice(0, 100),
      receivedBy: req.user._id,
    });
    await inv.save();
    res.json(await populated(Invoice.findById(inv._id)));
  } catch (e) {
    next(e);
  }
};

// Financial records are never deleted. An unpaid invoice can be voided by an admin.
exports.voidInvoice = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const inv = await Invoice.findById(req.params.id);
    if (!inv) return res.status(404).json({ message: "Invoice not found" });
    if (inv.status === "void") return res.status(400).json({ message: "Already void" });
    if (inv.payments.length > 0) {
      return res.status(400).json({ message: "This invoice has payments, so it can't be voided" });
    }
    inv.status = "void";
    await inv.save();
    res.json(await populated(Invoice.findById(inv._id)));
  } catch (e) {
    next(e);
  }
};
