// Admin-only management of staff login accounts (patients are not listed here).
const mongoose = require("mongoose");
const User = require("../models/User");
const Doctor = require("../models/Doctor");

const STAFF = ["admin", "doctor", "nurse", "receptionist", "pharmacist"];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const strip = (u) => {
  const o = u.toObject();
  delete o.password;
  return o;
};
// A doctor login may be linked to one doctor profile, and each profile to one login.
async function resolveDoctor(role, doctorId, selfId) {
  if (role !== "doctor" || !doctorId) return { id: null };
  if (!mongoose.isValidObjectId(doctorId) || !(await Doctor.exists({ _id: doctorId }))) {
    return { error: "Choose a valid doctor profile" };
  }
  const taken = await User.findOne({ doctor: doctorId, _id: { $ne: selfId } });
  if (taken) return { error: `That doctor profile is already linked to ${taken.email}` };
  return { id: doctorId };
}

const otherActiveAdmins = (excludeId) =>
  User.countDocuments({ role: "admin", active: { $ne: false }, _id: { $ne: excludeId } });

exports.list = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const q = { role: { $in: STAFF } };
    if (search) {
      const re = new RegExp(esc(String(search)), "i");
      q.$or = [{ name: re }, { email: re }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      User.find(q).populate("doctor", "name").sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(q),
    ]);
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (e) {
    next(e);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || typeof email !== "string" || !email) return res.status(400).json({ message: "Name and email are required" });
    if (!STAFF.includes(role)) return res.status(400).json({ message: "Choose a staff role" });
    if (typeof password !== "string" || password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (await User.findOne({ email: String(email).toLowerCase() })) {
      return res.status(400).json({ message: "Email already in use" });
    }
    const link = await resolveDoctor(role, req.body.doctor, null);
    if (link.error) return res.status(400).json({ message: link.error });
    const user = await User.create({ name, email, password, role, doctor: link.id, active: req.body.active !== false });
    res.status(201).json(strip(user));
  } catch (e) {
    next(e);
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const user = await User.findOne({ _id: req.params.id, role: { $in: STAFF } }).select("+password");
    if (!user) return res.status(404).json({ message: "Staff member not found" });

    const { name, email, role, active, password } = req.body;
    const isSelf = String(user._id) === String(req.user._id);
    const losingAdmin =
      user.role === "admin" && ((role !== undefined && role !== "admin") || active === false);

    if (isSelf && ((role !== undefined && role !== user.role) || active === false)) {
      return res.status(400).json({ message: "You can't change your own role or disable your own account" });
    }
    if (losingAdmin && (await otherActiveAdmins(user._id)) === 0) {
      return res.status(400).json({ message: "At least one active admin must remain" });
    }

    if (name !== undefined) user.name = name;
    if (role !== undefined) {
      if (!STAFF.includes(role)) return res.status(400).json({ message: "Choose a staff role" });
      user.role = role;
    }
    if (active !== undefined) user.active = Boolean(active);
    if (user.role !== "doctor") user.doctor = null;
    else if (req.body.doctor !== undefined) {
      const link = await resolveDoctor(user.role, req.body.doctor, user._id);
      if (link.error) return res.status(400).json({ message: link.error });
      user.doctor = link.id;
    }
    if (email !== undefined && String(email).toLowerCase() !== user.email) {
      if (await User.findOne({ email: String(email).toLowerCase() })) {
        return res.status(400).json({ message: "Email already in use" });
      }
      user.email = email;
    }
    if (password) {
      if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
      user.password = password;
    }

    await user.save();
    res.json(strip(user));
  } catch (e) {
    next(e);
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Not found" });
    const user = await User.findOne({ _id: req.params.id, role: { $in: STAFF } });
    if (!user) return res.status(404).json({ message: "Staff member not found" });
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ message: "You can't delete your own account" });
    }
    if (user.role === "admin" && (await otherActiveAdmins(user._id)) === 0) {
      return res.status(400).json({ message: "At least one active admin must remain" });
    }
    await user.deleteOne();
    res.json({ message: "Deleted" });
  } catch (e) {
    next(e);
  }
};
