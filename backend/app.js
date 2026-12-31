const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const routes = require("./routes");
const sanitize = require("./middleware/sanitize");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
app.disable("x-powered-by");
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1); // behind Nginx/Render/etc.

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",").map((s) => s.trim()) : "*" }));
app.use(express.json({ limit: "100kb" }));
app.use(sanitize);
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

// Slow down password guessing and account spam
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register-patient", authLimiter);

app.get("/", (req, res) => res.json({ status: "Hospital API running" }));
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
