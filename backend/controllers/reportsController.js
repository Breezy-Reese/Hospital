// Admin reports: everything is calculated here from the database for a chosen date range.
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const Invoice = require("../models/Invoice");
const { localDateStr, isDateStr, dayRange } = require("../utils/slots");

// "+03:00"-style offset of the server clock, so days group the way the hospital sees them
const tzOffset = () => {
  const m = -new Date().getTimezoneOffset();
  const a = Math.abs(m);
  return `${m >= 0 ? "+" : "-"}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
};

function parseRange(q) {
  const to = isDateStr(q.to) ? q.to : localDateStr();
  let from;
  if (isDateStr(q.from)) from = q.from;
  else {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    from = localDateStr(d);
  }
  if (from > to) return { error: "The start date must be on or before the end date" };
  const days = (new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 864e5 + 1;
  if (days > 366) return { error: "Choose a range of one year or less" };
  return { from, to, start: dayRange(from).start, end: dayRange(to).end };
}

exports.__test = { parseRange, tzOffset };

const inRange = (field, r) => ({ [field]: { $gte: r.start, $lte: r.end } });
const dayKey = (field) => ({ $dateToString: { format: "%Y-%m-%d", date: field, timezone: tzOffset() } });
const payments = (r) => [{ $unwind: "$payments" }, { $match: inRange("payments.date", r) }];

exports.overview = async (req, res, next) => {
  try {
    const r = parseRange(req.query);
    if (r.error) return res.status(400).json({ message: r.error });

    const apptMatch = { $match: inRange("date", r) };
    const [newPatients, apptStatus, apptPerDay, apptByDept, collected, byMethod, revPerDay, billed, outstanding] =
      await Promise.all([
        Patient.countDocuments(inRange("createdAt", r)),
        Appointment.aggregate([apptMatch, { $group: { _id: "$status", count: { $sum: 1 } } }]),
        Appointment.aggregate([apptMatch, { $group: { _id: dayKey("$date"), count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
        Appointment.aggregate([
          apptMatch,
          { $group: { _id: "$department", count: { $sum: 1 } } },
          { $lookup: { from: "departments", localField: "_id", foreignField: "_id", as: "d" } },
          { $unwind: "$d" },
          { $project: { _id: 0, department: "$d.name", count: 1 } },
          { $sort: { count: -1 } },
        ]),
        Invoice.aggregate([...payments(r), { $group: { _id: null, total: { $sum: "$payments.amount" } } }]),
        Invoice.aggregate([...payments(r), { $group: { _id: "$payments.method", amount: { $sum: "$payments.amount" } } }, { $sort: { amount: -1 } }]),
        Invoice.aggregate([...payments(r), { $group: { _id: dayKey("$payments.date"), amount: { $sum: "$payments.amount" } } }, { $sort: { _id: 1 } }]),
        Invoice.aggregate([
          { $match: { status: { $ne: "void" }, ...inRange("createdAt", r) } },
          { $group: { _id: null, total: { $sum: "$total" } } },
        ]),
        Invoice.aggregate([{ $match: { status: { $in: ["unpaid", "partial"] } } }, { $group: { _id: null, total: { $sum: "$balance" } } }]),
      ]);

    const status = { scheduled: 0, in_progress: 0, completed: 0, cancelled: 0 };
    apptStatus.forEach((s) => (status[s._id] = s.count));
    const apptTotal = Object.values(status).reduce((a, b) => a + b, 0);

    res.json({
      range: { from: r.from, to: r.to },
      newPatients,
      appointments: {
        total: apptTotal,
        byStatus: status,
        perDay: apptPerDay.map((d) => ({ date: d._id, count: d.count })),
        byDepartment: apptByDept,
      },
      revenue: {
        collected: collected[0]?.total || 0,
        billed: billed[0]?.total || 0,
        outstandingNow: outstanding[0]?.total || 0,
        byMethod: byMethod.map((m) => ({ method: m._id, amount: m.amount })),
        perDay: revPerDay.map((d) => ({ date: d._id, amount: d.amount })),
      },
    });
  } catch (e) {
    next(e);
  }
};

// Every payment in the range, for the CSV download
exports.payments = async (req, res, next) => {
  try {
    const r = parseRange(req.query);
    if (r.error) return res.status(400).json({ message: r.error });
    const rows = await Invoice.aggregate([
      ...payments(r),
      { $lookup: { from: "patients", localField: "patient", foreignField: "_id", as: "p" } },
      { $sort: { "payments.date": 1 } },
      { $limit: 5000 },
      {
        $project: {
          _id: 0,
          date: "$payments.date",
          invoiceNumber: 1,
          patient: { $arrayElemAt: ["$p.name", 0] },
          method: "$payments.method",
          reference: "$payments.reference",
          amount: "$payments.amount",
        },
      },
    ]);
    res.json({ items: rows });
  } catch (e) {
    next(e);
  }
};
