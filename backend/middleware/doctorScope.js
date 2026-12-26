// Keeps a doctor (who has a linked profile) inside their own work.
// Admins, nurses and unlinked doctor accounts are not affected.
const linked = (req) => req.user.role === "doctor" && req.user.doctor;

// List views: only this doctor's rows
exports.ownDoctorScope = (req, res, next) => {
  if (linked(req)) req.query.doctor = String(req.user.doctor);
  next();
};

// Creating: the author is always the signed-in doctor
exports.forceOwnDoctor = (req, res, next) => {
  if (linked(req)) req.body.doctor = String(req.user.doctor);
  next();
};

// Editing: a doctor can only edit what they wrote, and can't hand it to someone else
exports.ownOnly = (Model) => async (req, res, next) => {
  try {
    if (linked(req)) {
      const doc = await Model.findById(req.params.id).select("doctor");
      if (!doc) return res.status(404).json({ message: "Not found" });
      if (String(doc.doctor) !== String(req.user.doctor)) {
        return res.status(403).json({ message: "You can only edit your own entries" });
      }
      delete req.body.doctor;
    }
    next();
  } catch (e) {
    next(e);
  }
};
