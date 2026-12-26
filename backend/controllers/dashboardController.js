const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");
const Bed = require("../models/Bed");
const { toMinutes } = require("../utils/slots");

const dayBounds = (d = new Date()) => {
  const start = new Date(d); start.setHours(0, 0, 0, 0);
  const end = new Date(d); end.setHours(23, 59, 59, 999);
  return { start, end };
};

exports.getDashboard = async (req, res, next) => {
  try {
    const { start, end } = dayBounds();
    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 6); weekAgo.setHours(0, 0, 0, 0);
    const lastMonth = new Date(); lastMonth.setMonth(lastMonth.getMonth() - 1);

    const [
      totalPatients, patientsLastMonth, todayAppts, yesterdayAppts,
      activeDoctors, bedAgg, deptAgg, trendAgg, statusAgg, todayList,
    ] = await Promise.all([
      Patient.countDocuments(),
      Patient.countDocuments({ createdAt: { $lt: lastMonth } }),
      Appointment.countDocuments({ date: { $gte: start, $lte: end } }),
      Appointment.countDocuments({
        date: { $gte: new Date(start.getTime() - 864e5), $lte: new Date(end.getTime() - 864e5) },
      }),
      Doctor.countDocuments({ status: "active" }),
      Bed.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Patient.aggregate([
        { $group: { _id: "$department", count: { $sum: 1 } } },
        { $lookup: { from: "departments", localField: "_id", foreignField: "_id", as: "dept" } },
        { $unwind: "$dept" },
        { $project: { _id: 0, department: "$dept.name", count: 1 } },
        { $sort: { count: -1 } },
      ]),
      Patient.aggregate([
        { $match: { createdAt: { $gte: weekAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Appointment.aggregate([
        { $match: { date: { $gte: start, $lte: end } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Appointment.find({ date: { $gte: start, $lte: end } })
        .populate("patient", "name")
        .populate("doctor", "name")
        .populate("department", "name"),
    ]);

    const bedCounts = { available: 0, occupied: 0, maintenance: 0 };
    bedAgg.forEach((b) => (bedCounts[b._id] = b.count));
    const totalBeds = bedCounts.available + bedCounts.occupied + bedCounts.maintenance;

    const pct = (now, before) => (before ? +(((now - before) / before) * 100).toFixed(1) : 0);
    const statusCounts = { completed: 0, scheduled: 0, in_progress: 0, cancelled: 0 };
    statusAgg.forEach((s) => (statusCounts[s._id] = s.count));

    res.json({
      stats: {
        totalPatients,
        totalPatientsChange: pct(totalPatients, patientsLastMonth),
        todayAppointments: todayAppts,
        todayAppointmentsChange: pct(todayAppts, yesterdayAppts),
        activeDoctors,
        availableBeds: bedCounts.available,
        totalBeds,
      },
      bedOccupancy: {
        occupied: bedCounts.occupied,
        available: bedCounts.available,
        percent: totalBeds ? Math.round((bedCounts.occupied / totalBeds) * 100) : 0,
      },
      patientsByDepartment: deptAgg,
      patientTrend: trendAgg.map((t) => ({ date: t._id, count: t.count })),
      appointmentStatus: { total: todayAppts, ...statusCounts },
      // "time" is text like "10:30 AM", so sort by real clock time, then trim to the first 10
      todaysAppointments: [...todayList]
        .sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
        .slice(0, 10)
        .map((a) => ({
        id: a._id,
        patient: a.patient?.name,
        doctor: a.doctor?.name,
        department: a.department?.name,
        time: a.time,
        status: a.status,
      })),
    });
  } catch (e) {
    next(e);
  }
};
