const Setting = require("../models/Setting");
const { getHospital } = require("../utils/hospital");

const str = (v, max) => String(v ?? "").trim().slice(0, max);

exports.getHospital = async (req, res, next) => {
  try {
    res.json(await getHospital());
  } catch (e) {
    next(e);
  }
};

exports.updateHospital = async (req, res, next) => {
  try {
    const name = str(req.body.name, 100);
    if (!name) return res.status(400).json({ message: "The hospital name is required" });
    const hours = Array.isArray(req.body.hours)
      ? req.body.hours.map((h) => str(h, 100)).filter(Boolean).slice(0, 10)
      : [];

    await Setting.findByIdAndUpdate(
      "hospital",
      {
        name,
        phone: str(req.body.phone, 50),
        emergency: str(req.body.emergency, 50),
        address: str(req.body.address, 200),
        hours,
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json(await getHospital());
  } catch (e) {
    next(e);
  }
};
