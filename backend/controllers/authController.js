const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Patient = require("../models/Patient");

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, patient: u.patient || null, doctor: u.doctor || null,
});

// Staff accounts: admin only (route is protected). Patients cannot pick a role.
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (role === "patient") return res.status(400).json({ message: "Patients sign up from the public page" });
    if (await User.findOne({ email })) return res.status(400).json({ message: "Email already in use" });
    const user = await User.create({ name, email, password, role });
    res.status(201).json({ user: publicUser(user) });
  } catch (e) {
    next(e);
  }
};

// Public patient sign-up: always creates a NEW patient record and a patient-role login for it.
exports.registerPatient = async (req, res, next) => {
  try {
    const { name, email, password, phone, age, gender } = req.body;
    if (![name, email, password].every((v) => typeof v === "string" && v.trim())) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (await User.findOne({ email: String(email).toLowerCase() })) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const patient = await Patient.create({
      name, email, phone,
      age: age ? Number(age) : undefined,
      gender: gender || undefined,
    });
    const user = await User.create({ name, email, password, role: "patient", patient: patient._id });
    res.status(201).json({ token: sign(user._id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required" });
    }
    const user = await User.findOne({ email: String(email || "").toLowerCase() }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.active === false) {
      return res.status(403).json({ message: "This account has been disabled. Contact the administrator." });
    }
    res.json({ token: sign(user._id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
};

exports.me = (req, res) => res.json(publicUser(req.user));

// Own account: change display name (staff) and/or password. Wrong current password is a 400, not a 401,
// because the app signs people out on a 401.
exports.updateAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("+password");
    const { name, currentPassword, newPassword } = req.body;

    if (name !== undefined && user.role !== "patient") {
      const n = String(name).trim();
      if (!n) return res.status(400).json({ message: "Your name can't be empty" });
      user.name = n.slice(0, 100);
    }
    if (newPassword) {
      if (!currentPassword || !(await user.matchPassword(currentPassword))) {
        return res.status(400).json({ message: "Your current password is wrong" });
      }
      if (String(newPassword).length < 6) {
        return res.status(400).json({ message: "The new password must be at least 6 characters" });
      }
      user.password = newPassword;
    }
    await user.save();
    res.json(publicUser(user));
  } catch (e) {
    next(e);
  }
};
