// Diagnoses why a doctor login can't open the doctor workspace, and can fix the link.
//
//   node check-doctor-link.js <doctor-login-email>
//   node check-doctor-link.js <doctor-login-email> <doctorProfileId>     (links them)
//
// Run it from the backend folder.
require("dotenv").config();
const fs = require("fs");
const mongoose = require("mongoose");
const User = require("./models/User");
const Doctor = require("./models/Doctor");
require("./models/Department"); // needed so doctors can show their department

const yes = (b) => (b ? "yes" : "NO");

(async () => {
  const email = (process.argv[2] || "").toLowerCase();
  const linkTo = process.argv[3];
  if (!email) {
    console.log("Usage: node check-doctor-link.js <doctor-login-email> [doctorProfileId]");
    process.exit(1);
  }

  const hasField = Boolean(User.schema.path("doctor"));
  const staffCtl = fs.readFileSync("./controllers/staffController.js", "utf8").includes("resolveDoctor");
  const routes = fs.readFileSync("./routes/index.js", "utf8").includes("/doctor/overview");
  console.log("Backend files");
  console.log("  models/User.js has the doctor field:         ", yes(hasField));
  console.log("  controllers/staffController.js saves links:  ", yes(staffCtl));
  console.log("  routes/index.js has the doctor workspace:    ", yes(routes));

  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email });
  const doctors = await Doctor.find().populate("department", "name");

  console.log("\nDatabase");
  console.log(`  Connected to: ${mongoose.connection.name} on ${mongoose.connection.host}`);
  if (!user) {
    console.log(`  No login with the email ${email}`);
  } else {
    console.log(`  Login: ${user.name} | role: ${user.role} | linked doctor: ${user.doctor ? user.doctor : "NONE"}`);
  }
  const staff = await User.find({ role: { $ne: "patient" } }).sort({ createdAt: 1 });
  console.log(`  Staff logins (${staff.length}):`);
  staff.forEach((u) =>
    console.log(`    ${u.email}  |  ${u.name}  |  ${u.role}  |  doctor link: ${u.doctor ? "yes" : "none"}`)
  );
  console.log(`  Doctor profiles (${doctors.length}):`);
  doctors.forEach((d) => console.log(`    ${d._id}  ${d.name}  (${d.department?.name || "no department"})`));

  if (user && linkTo && hasField) {
    if (!mongoose.isValidObjectId(linkTo) || !doctors.some((d) => String(d._id) === linkTo)) {
      console.log("\nThat doctorProfileId isn't one of the ids listed above.");
    } else {
      await User.updateOne({ _id: user._id }, { $set: { doctor: linkTo, role: "doctor" } });
      console.log("\nLinked. Refresh the doctor's page.");
      process.exit(0);
    }
  }

  const linked = user?.doctor ? doctors.find((d) => String(d._id) === String(user.doctor)) : null;
  console.log("\nWhat to do");
  if (!hasField) console.log("  Replace backend/models/User.js with the new one, then restart the backend.");
  else if (!staffCtl) console.log("  Replace backend/controllers/staffController.js with the new one, then restart the backend.");
  else if (!routes) console.log("  Replace backend/routes/index.js with the new one, then restart the backend.");
  else if (!user) console.log("  No login has that email. Run the script again with the exact email from the Staff logins list above.");
  else if (user.role !== "doctor") console.log(`  This login's role is "${user.role}". Set it to Doctor on the Staff page.`);
  else if (doctors.length === 0) console.log("  There are no doctor profiles. Add one on the Doctors page first.");
  else if (!user.doctor) console.log("  Not linked. Either edit the account on the Staff page and pick a Doctor profile,\n  or run:  node check-doctor-link.js " + email + " <one of the ids above>");
  else if (!linked) console.log("  The linked profile was deleted. Link a new one with the same command and an id from above.");
  else console.log(`  All good: linked to ${linked.name}. Refresh the page (restart the backend if you just changed files).`);

  process.exit(0);
})().catch((e) => {
  console.error("Failed:", e.message);
  process.exit(1);
});
