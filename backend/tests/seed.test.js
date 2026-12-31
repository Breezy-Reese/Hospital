// The seed script is the first thing a new user runs, so it gets its own test.
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { start, MONGO_BASE } = require("./helpers");

let call, stop;
const dbName = "hospital_seed_test";

before(async () => {
  ({ call, stop } = await start(dbName)); // wipes the db and connects
  const r = spawnSync("node", ["seed.js"], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, MONGO_URI: `${MONGO_BASE}/${dbName}`, JWT_SECRET: process.env.JWT_SECRET },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});
after(async () => { await stop(); });

const login = async (email, password) => {
  const r = await call("POST", "/auth/login", { body: { email, password } });
  assert.equal(r.status, 200, `${email}: ${JSON.stringify(r.data)}`);
  return r.data.token;
};

describe("seeded demo data", () => {
  it("the three demo logins work and every main screen loads for them", async () => {
    const admin = await login("admin@hospital.com", "admin123");
    const doctor = await login("doctor@hospital.com", "doctor123");
    const patient = await login("patient@hospital.com", "patient123");

    for (const p of ["/dashboard", "/patients", "/appointments", "/doctors", "/departments", "/beds", "/medicines", "/records", "/lab-reports", "/invoices", "/inventory", "/users", "/reports"]) {
      assert.equal((await call("GET", p, { token: admin })).status, 200, `admin ${p}`);
    }

    const d = await call("GET", "/doctor/overview", { token: doctor });
    assert.equal(d.status, 200);
    assert.equal(d.data.doctor.name, "Dr. A. Verma");
    assert.ok(d.data.today.length >= 1, "the demo doctor has appointments today");
    assert.ok(d.data.pendingLabs.length >= 1);

    assert.equal((await call("GET", "/portal/appointments", { token: patient })).data.items.length, 2);
    assert.equal((await call("GET", "/portal/records", { token: patient })).data.items.length, 1);
    assert.equal((await call("GET", "/portal/lab-reports", { token: patient })).data.items.length, 1, "only the completed test");
    const inv = await call("GET", "/portal/invoices", { token: patient });
    assert.equal(inv.data.items.length, 2);
    assert.equal(inv.data.items.reduce((s, i) => s + i.balance, 0), 1500);
  });

  it("the public page and dashboard numbers are sensible", async () => {
    const pub = (await call("GET", "/public/overview")).data;
    assert.equal(pub.departments.length, 5);
    assert.equal(pub.doctors.length, 5);
    assert.equal(pub.stats.bedsAvailable, 30);
    const admin = await login("admin@hospital.com", "admin123");
    const dash = (await call("GET", "/dashboard", { token: admin })).data;
    assert.equal(dash.stats.totalBeds, 120);
    assert.equal(dash.bedOccupancy.percent, 75);
    assert.equal((await call("GET", "/invoices/summary", { token: admin })).data.outstanding, 1500);
  });
});
