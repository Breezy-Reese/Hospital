// Shared test helpers. Tests only ever touch databases whose names end in "test".
const mongoose = require("mongoose");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-for-hospital-tests-123456";
process.env.HOSPITAL_NAME = "Env Hospital";

const MONGO_BASE = process.env.MONGO_TEST_URL || "mongodb://127.0.0.1:27017";

async function start(dbName) {
  if (!dbName.endsWith("test")) throw new Error("Refusing to wipe a database whose name doesn't end in 'test'");
  process.env.MONGO_URI = `${MONGO_BASE}/${dbName}`;
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  const app = require("../app");
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  async function call(method, path, { token, body, rawBody } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    return { status: res.status, data, headers: res.headers };
  }

  async function stop() {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
  }
  return { call, stop, MONGO_BASE };
}

module.exports = { start, MONGO_BASE };
