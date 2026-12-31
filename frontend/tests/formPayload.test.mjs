import { test } from "node:test";
import assert from "node:assert/strict";
import { toForm, toPayload, to24, to12 } from "../src/utils/formPayload.js";

const bed = [
  { name: "ward", label: "Ward", required: true },
  { name: "status", label: "Status", options: ["available", "occupied", "maintenance"] },
  { name: "patient", label: "Patient", optionsFrom: "patients" },
];

test("time conversion round-trips and handles noon/midnight", () => {
  assert.equal(to24("10:30 AM"), "10:30");
  assert.equal(to24("02:30 PM"), "14:30");
  assert.equal(to24("12:00 PM"), "12:00");
  assert.equal(to24("12:00 AM"), "00:00");
  assert.equal(to12("14:30"), "02:30 PM");
  assert.equal(to12("00:15"), "12:15 AM");
  assert.equal(to12("12:00"), "12:00 PM");
});

test("an existing row fills the form; populated references become ids", () => {
  const f = toForm(bed, { ward: "W1", status: "occupied", patient: { _id: "abc", name: "Pat" } });
  assert.deepEqual(f, { ward: "W1", status: "occupied", patient: "abc" });
});

test("editing: clearing an optional reference sends null (so the bed is really freed)", () => {
  const p = toPayload(bed, { ward: "W1", status: "occupied", patient: "" }, true);
  assert.deepEqual(p, { ward: "W1", status: "occupied", patient: null });
});

test("creating: empty optional fields are simply left out", () => {
  assert.deepEqual(toPayload(bed, { ward: "W1", status: "", patient: "" }, false), { ward: "W1" });
});

test("editing never nulls fixed-choice fields, numbers, passwords or checkboxes", () => {
  const fields = [
    { name: "status", options: ["a", "b"] },
    { name: "qty", type: "number" },
    { name: "password", type: "password" },
    { name: "active", type: "checkbox" },
    { name: "notes", type: "textarea" },
    { name: "followUp", type: "date" },
  ];
  const p = toPayload(fields, { status: "", qty: "", password: "", active: false, notes: "", followUp: "" }, true);
  assert.deepEqual(p, { active: false, notes: null, followUp: null });
});

test("values are converted: numbers, 12-hour times, dates", () => {
  const fields = [{ name: "qty", type: "number" }, { name: "time", type: "time12" }, { name: "date", type: "date" }];
  assert.deepEqual(toPayload(fields, { qty: "5", time: "14:05", date: "2026-12-01" }), { qty: 5, time: "02:05 PM", date: "2026-12-01" });
  assert.equal(toForm([{ name: "date", type: "date" }], { date: "2026-12-01T12:00:00.000Z" }).date, "2026-12-01");
  assert.equal(toForm([{ name: "d", type: "date", defaultToday: true }], null).d, new Date().toLocaleDateString("en-CA"));
});

test("checkbox default only applies to new rows", () => {
  const f = [{ name: "active", type: "checkbox", defaultValue: true }];
  assert.equal(toForm(f, null).active, true);
  assert.equal(toForm(f, { active: false }).active, false);
  assert.equal(toForm(f, {}).active, true, "legacy rows without the flag count as active");
});
