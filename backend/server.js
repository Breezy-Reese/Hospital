require("dotenv").config();

const secret = process.env.JWT_SECRET || "";
const weak = secret.length < 16 || /change_this/i.test(secret);
if (weak) {
  const msg = "JWT_SECRET is missing or too weak. Set it in .env to a long random string (16+ characters).";
  if (process.env.NODE_ENV === "production") {
    console.error(msg);
    process.exit(1);
  }
  console.warn("WARNING: " + msg);
}

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;
connectDB().then(() => app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`)));
