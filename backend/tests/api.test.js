const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { start } = require("./helpers");
const { localDateStr, toMinutes } = require("../utils/slots");

const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return localDateStr(d); };
let call, stop;
const S = {}; // ids and tokens shared between the ordered tests below

// Assert a status and show the response body if it's wrong
const expect = (r, status) => assert.equal(r.status, status, `expected ${status}, got ${r.status}: ${JSON.stringify(r.data)}`);
const login = async (email, password) => {
  const r = await call("POST", "/auth/login", { body: { email, password } });
  expect(r, 200);
  return r.data.token;
};

before(async () => {
  ({ call, stop } = await start("hospital_test"));
  const User = require("../models/User");
  await User.create({ name: "Admin", email: "admin@test.com", password: "admin123", role: "admin" });
  S.admin = await login("admin@test.com", "admin123");
});
after(async () => { await stop(); });

describe("setup: departments, doctors, staff, patients", () => {
  it("admin creates departments and doctors", async () => {
    let r = await call("POST", "/departments", { token: S.admin, body: { name: "Cardiology" } }); expect(r, 201); S.deptA = r.data._id;
    r = await call("POST", "/departments", { token: S.admin, body: { name: "Pediatrics" } }); expect(r, 201); S.deptB = r.data._id;
    r = await call("POST", "/doctors", { token: S.admin, body: { name: "Dr. Alpha", department: S.deptA } }); expect(r, 201); S.docA = r.data._id;
    r = await call("POST", "/doctors", { token: S.admin, body: { name: "Dr. Beta", department: S.deptB } }); expect(r, 201); S.docB = r.data._id;
  });

  it("admin creates staff accounts, doctors linked to their profile", async () => {
    const mk = async (name, email, role, extra = {}) => {
      const r = await call("POST", "/users", { token: S.admin, body: { name, email, password: "pass1234", role, ...extra } });
      expect(r, 201);
      assert.equal(r.data.password, undefined, "password hash must never be returned");
      return r.data;
    };
    S.userDocA = await mk("Dr Alpha Login", "alpha@test.com", "doctor", { doctor: S.docA });
    S.userDocB = await mk("Dr Beta Login", "beta@test.com", "doctor", { doctor: S.docB });
    S.nurseUser = await mk("Nora Nurse", "nurse@test.com", "nurse");
    S.recepUser = await mk("Rita Reception", "recep@test.com", "receptionist");
    await mk("Phil Pharm", "pharm@test.com", "pharmacist");
    S.docAT = await login("alpha@test.com", "pass1234");
    S.docBT = await login("beta@test.com", "pass1234");
    S.nurse = await login("nurse@test.com", "pass1234");
    S.recep = await login("recep@test.com", "pass1234");
    S.pharm = await login("pharm@test.com", "pass1234");
  });

  it("patients sign up themselves", async () => {
    for (const [key, name] of [["p1", "Pat One"], ["p2", "Pat Two"]]) {
      const r = await call("POST", "/auth/register-patient", {
        body: { name, email: `${key}@test.com`, password: "pass1234", phone: "0700", age: "30", gender: "female" },
      });
      expect(r, 201);
      assert.equal(r.data.user.role, "patient");
      S[key] = r.data.token;
      S[key + "Id"] = r.data.user.patient;
    }
  });
});

describe("security: who can reach what", () => {
  it("no token -> 401, garbage token -> 401", async () => {
    expect(await call("GET", "/patients"), 401);
    expect(await call("GET", "/patients", { token: "not.a.token" }), 401);
  });

  it("login input is validated and injection attempts fail safely", async () => {
    expect(await call("POST", "/auth/login", { body: { email: "admin@test.com", password: "wrong" } }), 401);
    expect(await call("POST", "/auth/login", { body: {} }), 400);
    expect(await call("POST", "/auth/login", { body: { email: { $ne: null }, password: { $ne: null } } }), 400);
    expect(await call("POST", "/auth/login", { body: { email: "admin@test.com", password: { $gt: "" } } }), 400);
  });

  it("a patient cannot use any staff endpoint", async () => {
    for (const p of ["/patients", "/dashboard", "/invoices", "/records", "/lab-reports", "/users", "/reports", "/settings/hospital", "/inventory", "/beds", "/appointments", "/medicines"]) {
      assert.equal((await call("GET", p, { token: S.p1 })).status, 403, `patient reached ${p}`);
    }
  });

  it("a patient cannot create staff or escalate their role", async () => {
    assert.equal((await call("POST", "/auth/register", { token: S.p1, body: { name: "x", email: "x@test.com", password: "pass1234", role: "admin" } })).status, 403);
    assert.equal((await call("POST", "/auth/register", { body: { name: "x", email: "x@test.com", password: "pass1234", role: "admin" } })).status, 401);
    const r = await call("POST", "/auth/register-patient", { body: { name: "Sneaky", email: "sneaky@test.com", password: "pass1234", role: "admin" } });
    expect(r, 201);
    assert.equal(r.data.user.role, "patient", "role in a public sign-up must be ignored");
  });

  it("sign-up rejects duplicates, short passwords and non-string input", async () => {
    assert.equal((await call("POST", "/auth/register-patient", { body: { name: "Dup", email: "p1@test.com", password: "pass1234" } })).status, 400);
    assert.equal((await call("POST", "/auth/register-patient", { body: { name: "Short", email: "short@test.com", password: "123" } })).status, 400);
    assert.equal((await call("POST", "/auth/register-patient", { body: { name: "Obj", email: { a: 1 }, password: "pass1234" } })).status, 400);
  });

  it("staff-only roles: receptionist/pharmacist cannot read clinical data; nobody but admin manages staff", async () => {
    assert.equal((await call("GET", "/records", { token: S.recep })).status, 403);
    assert.equal((await call("GET", "/lab-reports", { token: S.pharm })).status, 403);
    assert.equal((await call("GET", "/invoices", { token: S.nurse })).status, 403);
    assert.equal((await call("GET", "/invoices", { token: S.docAT })).status, 403);
    assert.equal((await call("GET", "/users", { token: S.nurse })).status, 403);
    assert.equal((await call("GET", "/reports", { token: S.recep })).status, 403);
  });

  it("responses carry security headers and hide the framework", async () => {
    const r = await call("GET", "/public/overview");
    assert.equal(r.headers.get("x-powered-by"), null);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  });
});

describe("public dashboard", () => {
  it("shows departments, doctors and beds but no personal data", async () => {
    const r = await call("GET", "/public/overview");
    expect(r, 200);
    assert.equal(r.data.hospital.name, "Env Hospital");
    assert.equal(r.data.departments.length, 2);
    assert.equal(r.data.doctors.length, 2);
    const text = JSON.stringify(r.data);
    for (const secret of ["Pat One", "p1@test.com", "password", "0700"]) assert.ok(!text.includes(secret), `public data leaked "${secret}"`);
    const cardio = r.data.departments.find((d) => d.name === "Cardiology");
    assert.equal(cardio.doctors, 1);
    assert.equal(cardio.slotsTotal, 14);
    assert.equal(cardio.slotsOpen, 14);
  });
});

describe("patient portal: booking", () => {
  it("books a slot; the slot then shows as taken without revealing who", async () => {
    const r = await call("POST", "/portal/appointments", { token: S.p1, body: { doctor: S.docA, date: day(1), time: "10:00 AM" } });
    expect(r, 201);
    S.apptTomorrow = r.data._id;
    const slots = await call("GET", `/public/booked-slots?doctor=${S.docA}&date=${day(1)}`);
    expect(slots, 200);
    assert.equal(slots.data.slots.find((s) => s.time === "10:00 AM").booked, true);
    assert.ok(!JSON.stringify(slots.data).includes("Pat One"));
  });

  it("rejects a double booking, past dates, bad times, bad doctors", async () => {
    assert.equal((await call("POST", "/portal/appointments", { token: S.p2, body: { doctor: S.docA, date: day(1), time: "10:00 AM" } })).status, 409);
    assert.equal((await call("POST", "/portal/appointments", { token: S.p2, body: { doctor: S.docA, date: day(-1), time: "10:30 AM" } })).status, 400);
    assert.equal((await call("POST", "/portal/appointments", { token: S.p2, body: { doctor: S.docA, date: day(1), time: "10:07 AM" } })).status, 400);
    assert.equal((await call("POST", "/portal/appointments", { token: S.p2, body: { doctor: "nope", date: day(1), time: "10:30 AM" } })).status, 400);
  });

  it("patients can only cancel their own appointment, and the slot is freed", async () => {
    assert.equal((await call("PATCH", `/portal/appointments/${S.apptTomorrow}/cancel`, { token: S.p2 })).status, 404);
    const r = await call("PATCH", `/portal/appointments/${S.apptTomorrow}/cancel`, { token: S.p1 });
    expect(r, 200);
    assert.equal(r.data.status, "cancelled");
    assert.equal((await call("POST", "/portal/appointments", { token: S.p2, body: { doctor: S.docA, date: day(1), time: "10:00 AM" } })).status, 201);
    assert.equal((await call("PATCH", `/portal/appointments/${S.apptTomorrow}/cancel`, { token: S.p1 })).status, 400, "can't cancel twice");
  });

  it("each patient only sees their own appointments", async () => {
    const a = await call("GET", "/portal/appointments", { token: S.p1 });
    const b = await call("GET", "/portal/appointments", { token: S.p2 });
    expect(a, 200);
    assert.equal(a.data.items.length, 1);
    assert.equal(b.data.items.length, 1);
    assert.notEqual(a.data.items[0].status, b.data.items[0].status);
  });
});

describe("doctor workspace and scoping", () => {
  it("overview lists the doctor's own appointments today, in clock order, and statuses can be advanced", async () => {
    for (const [tok, time] of [[S.p1, "02:00 PM"], [S.p2, "09:00 AM"]]) {
      expect(await call("POST", "/portal/appointments", { token: tok, body: { doctor: S.docA, date: day(0), time } }), 201);
    }
    expect(await call("POST", "/portal/appointments", { token: S.p2, body: { doctor: S.docB, date: day(0), time: "09:30 AM" } }), 201);

    const r = await call("GET", "/doctor/overview", { token: S.docAT });
    expect(r, 200);
    assert.deepEqual(r.data.today.map((a) => a.time), ["09:00 AM", "02:00 PM"]);
    assert.equal(r.data.doctor.name, "Dr. Alpha");
    S.apptToday = r.data.today[0].id;

    const st = await call("PATCH", `/doctor/appointments/${S.apptToday}/status`, { token: S.docAT, body: { status: "in_progress" } });
    expect(st, 200);
    assert.equal((await call("PATCH", `/doctor/appointments/${S.apptToday}/status`, { token: S.docBT, body: { status: "completed" } })).status, 404, "another doctor can't move it");
    assert.equal((await call("PATCH", `/doctor/appointments/${S.apptToday}/status`, { token: S.docAT, body: { status: "bogus" } })).status, 400);
  });

  it("an admin has no doctor workspace; an unlinked doctor gets a clear message", async () => {
    assert.equal((await call("GET", "/doctor/overview", { token: S.admin })).status, 403);
    const r = await call("POST", "/users", { token: S.admin, body: { name: "Unlinked", email: "unlinked@test.com", password: "pass1234", role: "doctor" } });
    expect(r, 201);
    const t = await login("unlinked@test.com", "pass1234");
    const o = await call("GET", "/doctor/overview", { token: t });
    expect(o, 400);
    assert.match(o.data.message, /link/i);
  });

  it("a doctor's appointment list only contains their own, even if they ask for others", async () => {
    const r = await call("GET", `/appointments?limit=100&doctor=${S.docB}`, { token: S.docAT });
    expect(r, 200);
    assert.ok(r.data.items.length >= 2);
    for (const a of r.data.items) assert.equal(a.doctor._id, S.docA);
  });

  it("the same doctor profile can't be linked to two logins", async () => {
    const r = await call("POST", "/users", { token: S.admin, body: { name: "Copy", email: "copy@test.com", password: "pass1234", role: "doctor", doctor: S.docA } });
    expect(r, 400);
    assert.match(r.data.message, /already linked/);
  });
});

describe("medical records", () => {
  it("a doctor's record is always signed with their own name, even if they try to spoof", async () => {
    const r = await call("POST", "/records", { token: S.docAT, body: { patient: S.p1Id, doctor: S.docB, diagnosis: "Flu", prescription: "Rest" } });
    expect(r, 201);
    assert.equal(r.data.doctor, S.docA);
    S.recA = r.data._id;
  });

  it("doctors can edit only their own records and cannot reassign them", async () => {
    assert.equal((await call("PUT", `/records/${S.recA}`, { token: S.docBT, body: { diagnosis: "Hacked" } })).status, 403);
    const r = await call("PUT", `/records/${S.recA}`, { token: S.docAT, body: { diagnosis: "Flu (updated)", doctor: S.docB } });
    expect(r, 200);
    assert.equal(r.data.doctor, S.docA);
    assert.equal(r.data.diagnosis, "Flu (updated)");
  });

  it("nurses can read but not write; admin can write for any doctor", async () => {
    assert.equal((await call("GET", "/records", { token: S.nurse })).status, 200);
    assert.equal((await call("POST", "/records", { token: S.nurse, body: { patient: S.p1Id, doctor: S.docA, diagnosis: "x" } })).status, 403);
    const r = await call("POST", "/records", { token: S.admin, body: { patient: S.p2Id, doctor: S.docB, diagnosis: "Asthma review" } });
    expect(r, 201);
    assert.equal(r.data.doctor, S.docB);
  });

  it("each patient sees only their own records", async () => {
    const a = await call("GET", "/portal/records", { token: S.p1 });
    const b = await call("GET", "/portal/records", { token: S.p2 });
    assert.deepEqual(a.data.items.map((i) => i.diagnosis), ["Flu (updated)"]);
    assert.deepEqual(b.data.items.map((i) => i.diagnosis), ["Asthma review"]);
  });

  it("records require a diagnosis", async () => {
    assert.equal((await call("POST", "/records", { token: S.admin, body: { patient: S.p1Id, doctor: S.docA } })).status, 400);
  });
});

describe("lab reports", () => {
  it("patients only see completed results", async () => {
    const r = await call("POST", "/lab-reports", { token: S.docAT, body: { patient: S.p1Id, doctor: S.docB, testName: "CBC" } });
    expect(r, 201);
    assert.equal(r.data.doctor, S.docA, "author forced to the signed-in doctor");
    assert.equal(r.data.status, "requested");
    S.lab = r.data._id;
    assert.equal((await call("GET", "/portal/lab-reports", { token: S.p1 })).data.items.length, 0);

    expect(await call("PUT", `/lab-reports/${S.lab}`, { token: S.docAT, body: { status: "in_progress" } }), 200);
    assert.equal((await call("GET", "/portal/lab-reports", { token: S.p1 })).data.items.length, 0);

    expect(await call("PUT", `/lab-reports/${S.lab}`, { token: S.nurse, body: { status: "completed", result: "Hb 13", resultDate: day(0) } }), 200);
    const mine = await call("GET", "/portal/lab-reports", { token: S.p1 });
    assert.equal(mine.data.items.length, 1);
    assert.equal(mine.data.items[0].result, "Hb 13");
    assert.equal((await call("GET", "/portal/lab-reports", { token: S.p2 })).data.items.length, 0);
  });

  it("doctors can't edit another doctor's lab request", async () => {
    assert.equal((await call("PUT", `/lab-reports/${S.lab}`, { token: S.docBT, body: { result: "tampered" } })).status, 403);
  });
});

describe("billing", () => {
  it("creates an invoice with server-side totals and sequential numbers", async () => {
    const r = await call("POST", "/invoices", {
      token: S.recep,
      body: { patient: S.p1Id, discount: 100, items: [{ description: "Consultation", quantity: 1, unitPrice: 1500 }, { description: "Blood test", quantity: 2, unitPrice: 400 }], total: 1, balance: 1, status: "paid" },
    });
    expect(r, 201);
    assert.equal(r.data.invoiceNumber, "INV-00001");
    assert.equal(r.data.subtotal, 2300);
    assert.equal(r.data.total, 2200, "client-sent total must be ignored");
    assert.equal(r.data.status, "unpaid");
    S.inv1 = r.data._id;
    const r2 = await call("POST", "/invoices", { token: S.admin, body: { patient: S.p2Id, items: [{ description: "X-ray", quantity: 1, unitPrice: 900 }] } });
    assert.equal(r2.data.invoiceNumber, "INV-00002");
    S.inv2 = r2.data._id;
  });

  it("rejects invalid invoices", async () => {
    const bad = [
      { patient: S.p1Id, items: [] },
      { patient: S.p1Id, items: [{ description: "x", quantity: 0, unitPrice: 5 }] },
      { patient: S.p1Id, items: [{ description: "x", quantity: 1.5, unitPrice: 5 }] },
      { patient: S.p1Id, items: [{ description: "x", quantity: 1, unitPrice: -5 }] },
      { patient: S.p1Id, items: [{ description: "", quantity: 1, unitPrice: 5 }] },
      { patient: S.p1Id, discount: 99999, items: [{ description: "x", quantity: 1, unitPrice: 5 }] },
      { patient: S.p1Id, discount: 5, items: [{ description: "x", quantity: 1, unitPrice: 5 }] },
      { patient: "nope", items: [{ description: "x", quantity: 1, unitPrice: 5 }] },
    ];
    for (const body of bad) assert.equal((await call("POST", "/invoices", { token: S.recep, body })).status, 400, JSON.stringify(body));
  });

  it("payments move the status unpaid -> partial -> paid and can't overpay", async () => {
    assert.equal((await call("POST", `/invoices/${S.inv1}/payments`, { token: S.recep, body: { amount: 5000, method: "cash" } })).status, 400);
    assert.equal((await call("POST", `/invoices/${S.inv1}/payments`, { token: S.recep, body: { amount: 0, method: "cash" } })).status, 400);
    assert.equal((await call("POST", `/invoices/${S.inv1}/payments`, { token: S.recep, body: { amount: 100, method: "bitcoin" } })).status, 400);

    let r = await call("POST", `/invoices/${S.inv1}/payments`, { token: S.recep, body: { amount: 1000, method: "mpesa", reference: "QWE123" } });
    expect(r, 200);
    assert.equal(r.data.status, "partial");
    assert.equal(r.data.balance, 1200);
    assert.equal(r.data.payments[0].receivedBy.name, "Rita Reception");

    r = await call("PUT", `/invoices/${S.inv1}`, { token: S.recep, body: { items: [{ description: "Cheap", quantity: 1, unitPrice: 500 }] } });
    expect(r, 400);
    assert.match(r.data.message, /already been paid/);

    r = await call("POST", `/invoices/${S.inv1}/payments`, { token: S.recep, body: { amount: 1200, method: "cash" } });
    expect(r, 200);
    assert.equal(r.data.status, "paid");
    assert.equal(r.data.balance, 0);
    assert.equal((await call("POST", `/invoices/${S.inv1}/payments`, { token: S.recep, body: { amount: 1, method: "cash" } })).status, 400, "nothing left to pay");
  });

  it("voiding: admin only, and only when there are no payments", async () => {
    assert.equal((await call("POST", `/invoices/${S.inv1}/void`, { token: S.admin })).status, 400);
    assert.equal((await call("POST", `/invoices/${S.inv2}/void`, { token: S.recep })).status, 403);
    const r = await call("POST", `/invoices/${S.inv2}/void`, { token: S.admin });
    expect(r, 200);
    assert.equal(r.data.status, "void");
    assert.equal((await call("PUT", `/invoices/${S.inv2}`, { token: S.admin, body: { items: [{ description: "x", quantity: 1, unitPrice: 1 }] } })).status, 400);
    assert.equal((await call("POST", `/invoices/${S.inv2}/payments`, { token: S.admin, body: { amount: 1, method: "cash" } })).status, 400);
  });

  it("list, filter, search and summary work", async () => {
    let r = await call("GET", "/invoices?status=paid", { token: S.recep });
    assert.equal(r.data.items.length, 1);
    r = await call("GET", "/invoices?search=Pat%20One", { token: S.recep });
    assert.equal(r.data.items.length, 1);
    r = await call("GET", "/invoices?search=INV-00002", { token: S.recep });
    assert.equal(r.data.items.length, 1);
    r = await call("GET", "/invoices?search=(", { token: S.recep });
    expect(r, 200);
    r = await call("GET", "/invoices/summary", { token: S.recep });
    assert.equal(r.data.collectedToday, 2200);
    assert.equal(r.data.outstanding, 0);
  });

  it("patients see only their own non-void invoices", async () => {
    const a = await call("GET", "/portal/invoices", { token: S.p1 });
    assert.equal(a.data.items.length, 1);
    assert.equal(a.data.items[0].invoiceNumber, "INV-00001");
    assert.equal(a.data.items[0].payments[0].receivedBy, undefined, "staff identity is hidden from patients");
    assert.equal((await call("GET", "/portal/invoices", { token: S.p2 })).data.items.length, 0, "p2's only invoice is void");
  });
});

describe("beds stay in step with admissions", () => {
  it("assigning a patient occupies the bed and admits them; clearing frees both", async () => {
    let r = await call("POST", "/beds", { token: S.nurse, body: { ward: "Ward 1", number: "001" } });
    expect(r, 201); S.bed1 = r.data._id;
    r = await call("POST", "/beds", { token: S.nurse, body: { ward: "Ward 1", number: "002" } });
    expect(r, 201); S.bed2 = r.data._id;
    assert.equal((await call("POST", "/beds", { token: S.nurse, body: { ward: "Ward 1", number: "003", status: "occupied" } })).status, 400, "occupied needs a patient");

    r = await call("PUT", `/beds/${S.bed1}`, { token: S.nurse, body: { patient: S.p1Id } });
    expect(r, 200);
    assert.equal(r.data.status, "occupied");
    assert.equal((await call("GET", `/patients/${S.p1Id}`, { token: S.nurse })).data.admitted, true);

    r = await call("PUT", `/beds/${S.bed2}`, { token: S.nurse, body: { patient: S.p1Id } });
    expect(r, 409);

    r = await call("PUT", `/beds/${S.bed1}`, { token: S.nurse, body: { patient: null, status: "occupied" } });
    expect(r, 200);
    assert.equal(r.data.status, "available");
    assert.equal(r.data.patient, null);
    assert.equal((await call("GET", `/patients/${S.p1Id}`, { token: S.nurse })).data.admitted, false);
  });

  it("moving a patient between beds, discharging, and deleting a bed all keep things consistent", async () => {
    await call("PUT", `/beds/${S.bed1}`, { token: S.nurse, body: { patient: S.p1Id } });
    let r = await call("PUT", `/beds/${S.bed1}`, { token: S.nurse, body: { patient: S.p2Id } });
    expect(r, 200);
    assert.equal((await call("GET", `/patients/${S.p1Id}`, { token: S.nurse })).data.admitted, false, "previous patient discharged");
    assert.equal((await call("GET", `/patients/${S.p2Id}`, { token: S.nurse })).data.admitted, true);

    expect(await call("PUT", `/patients/${S.p2Id}`, { token: S.recep, body: { admitted: false } }), 200);
    r = await call("GET", `/beds?limit=10`, { token: S.nurse });
    const b1 = r.data.items.find((b) => b._id === S.bed1);
    assert.equal(b1.status, "available");
    assert.equal(b1.patient, null, "discharge frees the bed");

    await call("PUT", `/beds/${S.bed2}`, { token: S.nurse, body: { patient: S.p1Id } });
    assert.equal((await call("DELETE", `/beds/${S.bed2}`, { token: S.admin })).status, 200);
    assert.equal((await call("GET", `/patients/${S.p1Id}`, { token: S.nurse })).data.admitted, false);
  });

  it("bed counts on the dashboard match reality", async () => {
    await call("PUT", `/beds/${S.bed1}`, { token: S.nurse, body: { patient: S.p1Id } });
    const r = await call("GET", "/dashboard", { token: S.admin });
    expect(r, 200);
    assert.equal(r.data.stats.totalBeds, 1);
    assert.equal(r.data.bedOccupancy.occupied, 1);
    assert.equal(r.data.stats.availableBeds, 0);
    await call("PUT", `/beds/${S.bed1}`, { token: S.nurse, body: { patient: null } });
  });
});

describe("admin dashboard", () => {
  it("lists today's appointments in true clock order (AM before PM)", async () => {
    const r = await call("GET", "/dashboard", { token: S.admin });
    expect(r, 200);
    const times = r.data.todaysAppointments.map((a) => a.time);
    assert.ok(times.length >= 3);
    const mins = times.map(toMinutes);
    assert.deepEqual(mins, [...mins].sort((a, b) => a - b), `not in clock order: ${times}`);
    assert.equal(r.data.stats.activeDoctors, 2);
  });
});

describe("staff management", () => {
  it("an admin can't demote, disable or delete themselves", async () => {
    const me = (await call("GET", "/auth/me", { token: S.admin })).data.id;
    assert.equal((await call("PUT", `/users/${me}`, { token: S.admin, body: { role: "nurse" } })).status, 400);
    assert.equal((await call("PUT", `/users/${me}`, { token: S.admin, body: { active: false } })).status, 400);
    assert.equal((await call("DELETE", `/users/${me}`, { token: S.admin })).status, 400);
  });

  it("a disabled account can't sign in and its existing token stops working; re-enabling restores it", async () => {
    expect(await call("PUT", `/users/${S.nurseUser._id}`, { token: S.admin, body: { active: false } }), 200);
    assert.equal((await call("POST", "/auth/login", { body: { email: "nurse@test.com", password: "pass1234" } })).status, 403);
    assert.equal((await call("GET", "/beds", { token: S.nurse })).status, 403);
    expect(await call("PUT", `/users/${S.nurseUser._id}`, { token: S.admin, body: { active: true } }), 200);
    S.nurse = await login("nurse@test.com", "pass1234");
  });

  it("validates new staff and hides password hashes", async () => {
    assert.equal((await call("POST", "/users", { token: S.admin, body: { name: "x", email: "nurse@test.com", password: "pass1234", role: "nurse" } })).status, 400, "duplicate email");
    assert.equal((await call("POST", "/users", { token: S.admin, body: { name: "x", email: "y@test.com", password: "123", role: "nurse" } })).status, 400, "short password");
    assert.equal((await call("POST", "/users", { token: S.admin, body: { name: "x", email: "y@test.com", password: "pass1234", role: "patient" } })).status, 400, "patients aren't staff");
    const r = await call("GET", "/users?limit=50", { token: S.admin });
    assert.ok(r.data.items.length >= 5);
    assert.ok(r.data.items.every((u) => u.password === undefined && u.role !== "patient"));
  });

  it("changing a doctor account to another role clears its doctor link", async () => {
    const r = await call("PUT", `/users/${S.userDocB._id}`, { token: S.admin, body: { role: "nurse" } });
    expect(r, 200);
    assert.equal(r.data.doctor, null);
    expect(await call("PUT", `/users/${S.userDocB._id}`, { token: S.admin, body: { role: "doctor", doctor: S.docB } }), 200);
  });
});

describe("reports", () => {
  it("totals match the payments recorded today", async () => {
    const r = await call("GET", `/reports?from=${day(-1)}&to=${day(1)}`, { token: S.admin });
    expect(r, 200);
    assert.equal(r.data.revenue.collected, 2200);
    assert.equal(r.data.revenue.billed, 2200, "void invoices are not counted");
    assert.equal(r.data.revenue.outstandingNow, 0);
    const methods = Object.fromEntries(r.data.revenue.byMethod.map((m) => [m.method, m.amount]));
    assert.deepEqual(methods, { cash: 1200, mpesa: 1000 });
    assert.ok(r.data.appointments.total >= 4);
    assert.equal(r.data.newPatients, 3, "p1, p2 and the sneaky sign-up");
    const sum = r.data.appointments.byDepartment.reduce((a, d) => a + d.count, 0);
    assert.equal(sum, r.data.appointments.total);
  });

  it("validates the range and exports payments", async () => {
    assert.equal((await call("GET", `/reports?from=${day(5)}&to=${day(1)}`, { token: S.admin })).status, 400);
    assert.equal((await call("GET", "/reports?from=2020-01-01&to=2026-12-01", { token: S.admin })).status, 400);
    const r = await call("GET", `/reports/payments?from=${day(-1)}&to=${day(1)}`, { token: S.admin });
    expect(r, 200);
    assert.equal(r.data.items.length, 2);
    assert.equal(r.data.items[0].patient, "Pat One");
    assert.equal(r.data.items[0].invoiceNumber, "INV-00001");
  });
});

describe("settings and account", () => {
  it("hospital details: env fallback, then saved values win and clean input", async () => {
    assert.equal((await call("GET", "/settings/hospital", { token: S.admin })).data.name, "Env Hospital");
    assert.equal((await call("PUT", "/settings/hospital", { token: S.admin, body: { name: "  " } })).status, 400);
    assert.equal((await call("PUT", "/settings/hospital", { token: S.docAT, body: { name: "Hack" } })).status, 403);
    const r = await call("PUT", "/settings/hospital", { token: S.admin, body: { name: "Test General", phone: "", emergency: "999", address: "", hours: ["Mon 8-5", "  ", "Sat 9-1"] } });
    expect(r, 200);
    const pub = (await call("GET", "/public/overview")).data.hospital;
    assert.equal(pub.name, "Test General");
    assert.equal(pub.emergency, "999");
    assert.equal(pub.phone, "");
    assert.deepEqual(pub.hours, ["Mon 8-5", "Sat 9-1"]);
  });

  it("changing your own password needs the right current password (and never signs you out)", async () => {
    let r = await call("PUT", "/account", { token: S.nurse, body: { name: "Nora N", currentPassword: "WRONG", newPassword: "newpass123" } });
    expect(r, 400);
    assert.equal((await call("PUT", "/account", { token: S.nurse, body: { currentPassword: "pass1234", newPassword: "123" } })).status, 400);
    r = await call("PUT", "/account", { token: S.nurse, body: { name: "Nora N", currentPassword: "pass1234", newPassword: "newpass123" } });
    expect(r, 200);
    assert.equal(r.data.name, "Nora N");
    assert.equal((await call("POST", "/auth/login", { body: { email: "nurse@test.com", password: "pass1234" } })).status, 401);
    await login("nurse@test.com", "newpass123");
  });

  it("patients can change their password but not their login name", async () => {
    const r = await call("PUT", "/account", { token: S.p1, body: { name: "Renamed", currentPassword: "pass1234", newPassword: "patient456" } });
    expect(r, 200);
    assert.equal(r.data.name, "Pat One");
    await login("p1@test.com", "patient456");
  });
});

describe("inventory", () => {
  it("role rules and validation", async () => {
    assert.equal((await call("POST", "/inventory", { token: S.nurse, body: { name: "Gloves", quantity: 5, unit: "boxes" } })).status, 201);
    assert.equal((await call("POST", "/inventory", { token: S.docAT, body: { name: "Nope" } })).status, 403);
    assert.equal((await call("GET", "/inventory", { token: S.docAT })).status, 200);
    assert.equal((await call("GET", "/inventory", { token: S.recep })).status, 403);
    assert.equal((await call("POST", "/inventory", { token: S.nurse, body: { name: "Bad", quantity: -3 } })).status, 400);
    assert.equal((await call("POST", "/inventory", { token: S.nurse, body: { name: "Bad", category: "weapons" } })).status, 400);
  });
});

describe("robustness", () => {
  it("odd input never crashes the server", async () => {
    expect(await call("GET", "/patients?search=(", { token: S.admin }), 200);
    expect(await call("GET", "/patients?search=.*%5B", { token: S.admin }), 200);
    const inj = await call("GET", "/patients?name[$ne]=x", { token: S.admin });
    assert.equal(inj.status, 400, "operator keys must be stripped before reaching the database");
    const inj2 = await call("GET", "/patients?name[$regex]=.*", { token: S.admin });
    assert.equal(inj2.status, 400);
    assert.equal((await call("GET", "/patients/notanid", { token: S.admin })).status, 400);
    assert.equal((await call("PUT", "/patients/notanid", { token: S.admin, body: { name: "x" } })).status, 400);
    assert.equal((await call("GET", "/patients/000000000000000000000000", { token: S.admin })).status, 404);
    assert.equal((await call("POST", "/patients", { token: S.admin, rawBody: "{bad json" })).status, 400);
    assert.equal((await call("GET", "/no/such/route")).status, 404);
  });

  it("huge page sizes are capped and oversized bodies are refused", async () => {
    const r = await call("GET", "/patients?limit=999999&page=-4", { token: S.admin });
    expect(r, 200);
    assert.equal(r.data.page, 1);
    const big = await call("POST", "/patients", { token: S.admin, body: { name: "x".repeat(200000) } });
    assert.equal(big.status, 413);
  });

  it("validation errors say what is wrong", async () => {
    const r = await call("POST", "/patients", { token: S.admin, body: { age: 4 } });
    expect(r, 400);
    assert.match(r.data.message, /name/i);
  });
});
