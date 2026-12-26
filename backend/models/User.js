const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ["admin", "doctor", "nurse", "receptionist", "pharmacist", "patient"],
      default: "receptionist",
    },
    // Only set for role "patient": links the login to exactly one patient record
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", default: null },
    // Admins can disable an account without deleting it
    active: { type: Boolean, default: true },
    // Only for role "doctor": links the login to that doctor's profile
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", default: null },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model("User", userSchema);
