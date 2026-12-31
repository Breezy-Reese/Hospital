import ResourcePage from "./ResourcePage";
import { Badge, StatusBadge } from "../components/Badge";

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "—";
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "—");

const patients = {
  endpoint: "patients", title: "Patients", singular: "patient",
  columns: [
    { label: "Name", key: "name", render: (r) => <span className="font-semibold">{r.name}</span> },
    { label: "Age", key: "age" },
    { label: "Gender", render: (r) => cap(r.gender) },
    { label: "Department", key: "department.name" },
    { label: "Phone", key: "phone" },
    { label: "Status", render: (r) => <Badge tone={r.admitted ? "violet" : "gray"}>{r.admitted ? "Admitted" : "Outpatient"}</Badge> },
  ],
  fields: [
    { name: "name", label: "Full name", required: true },
    { name: "age", label: "Age", type: "number" },
    { name: "gender", label: "Gender", options: ["male", "female", "other"] },
    { name: "phone", label: "Phone" },
    { name: "address", label: "Address" },
    { name: "department", label: "Department", optionsFrom: "departments" },
    { name: "admitted", label: "Currently admitted (unticking frees their bed)", type: "checkbox" },
  ],
};

const appointments = {
  endpoint: "appointments", title: "Appointments", singular: "appointment", searchable: false,
  columns: [
    { label: "Patient", render: (r) => <span className="font-semibold">{r.patient?.name ?? "—"}</span> },
    { label: "Doctor", key: "doctor.name" },
    { label: "Department", key: "department.name" },
    { label: "Date", render: (r) => fmtDate(r.date) },
    { label: "Time", key: "time" },
    { label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ],
  fields: [
    { name: "patient", label: "Patient", required: true, optionsFrom: "patients" },
    { name: "doctor", label: "Doctor", required: true, optionsFrom: "doctors" },
    { name: "department", label: "Department", required: true, optionsFrom: "departments" },
    { name: "date", label: "Date", type: "date", required: true },
    { name: "time", label: "Time", type: "time12", required: true },
    { name: "status", label: "Status", options: ["scheduled", "in_progress", "completed", "cancelled"] },
    { name: "notes", label: "Notes" },
  ],
};

const doctors = {
  endpoint: "doctors", title: "Doctors", singular: "doctor",
  columns: [
    { label: "Name", render: (r) => <span className="font-semibold">{r.name}</span> },
    { label: "Department", key: "department.name" },
    { label: "Phone", key: "phone" },
    { label: "Email", key: "email" },
    { label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ],
  fields: [
    { name: "name", label: "Full name", required: true },
    { name: "department", label: "Department", required: true, optionsFrom: "departments" },
    { name: "phone", label: "Phone" },
    { name: "email", label: "Email", type: "email" },
    { name: "photo", label: "Photo URL (optional)", type: "url" },
    { name: "status", label: "Status", options: ["active", "on_leave", "inactive"] },
  ],
};

const departments = {
  endpoint: "departments", title: "Departments", singular: "department",
  columns: [
    { label: "Name", render: (r) => <span className="font-semibold">{r.name}</span> },
    { label: "Description", key: "description" },
  ],
  fields: [
    { name: "name", label: "Department name", required: true },
    { name: "description", label: "Description" },
  ],
};

const beds = {
  endpoint: "beds", title: "Ward & Beds", singular: "bed",
  columns: [
    { label: "Ward", key: "ward" },
    { label: "Bed number", render: (r) => <span className="font-semibold">{r.number}</span> },
    { label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { label: "Patient", key: "patient.name" },
  ],
  fields: [
    { name: "ward", label: "Ward", required: true },
    { name: "number", label: "Bed number", required: true },
    { name: "status", label: "Status", options: ["available", "occupied", "maintenance"] },
    { name: "patient", label: "Patient (choosing one marks the bed occupied and admits them; clear it to free the bed)", optionsFrom: "patients" },
  ],
};

const medicines = {
  endpoint: "medicines", title: "Pharmacy", singular: "medicine",
  columns: [
    { label: "Medicine", render: (r) => <span className="font-semibold">{r.name}</span> },
    { label: "In stock", key: "stock" },
    { label: "Reorder level", key: "reorderLevel" },
    { label: "Price", render: (r) => `KES ${r.price}` },
    { label: "Stock status", render: (r) => <Badge tone={r.stock <= r.reorderLevel ? "pink" : "green"}>{r.stock <= r.reorderLevel ? "Low stock" : "OK"}</Badge> },
  ],
  fields: [
    { name: "name", label: "Medicine name", required: true },
    { name: "stock", label: "Units in stock", type: "number" },
    { name: "reorderLevel", label: "Reorder level", type: "number" },
    { name: "price", label: "Price (KES)", type: "number" },
  ],
};

const records = {
  endpoint: "records", title: "Medical Records", singular: "record",
  columns: [
    { label: "Date", render: (r) => fmtDate(r.date) },
    { label: "Patient", render: (r) => <span className="font-semibold">{r.patient?.name ?? "—"}</span> },
    { label: "Doctor", key: "doctor.name" },
    { label: "Diagnosis", render: (r) => <span className="line-clamp-2 max-w-xs">{r.diagnosis}</span> },
    { label: "Follow-up", render: (r) => (r.followUp ? fmtDate(r.followUp) : "—") },
  ],
  fields: [
    { name: "patient", label: "Patient", required: true, optionsFrom: "patients" },
    { name: "doctor", label: "Doctor", required: true, optionsFrom: "doctors", hideWhen: (u) => u?.role === "doctor" && Boolean(u?.doctor) },
    { name: "date", label: "Visit date", type: "date", required: true, defaultToday: true },
    { name: "complaint", label: "Reason for visit", type: "textarea" },
    { name: "diagnosis", label: "Diagnosis", type: "textarea", required: true },
    { name: "treatment", label: "Treatment and notes", type: "textarea" },
    { name: "prescription", label: "Prescription (one medicine per line)", type: "textarea" },
    { name: "followUp", label: "Follow-up date", type: "date" },
  ],
};

const ROLE_TONE = { admin: "violet", doctor: "blue", nurse: "green", receptionist: "yellow", pharmacist: "pink" };
const staffUsers = {
  endpoint: "users", title: "Staff", singular: "staff member",
  columns: [
    { label: "Name", render: (r) => <span className="font-semibold">{r.name}</span> },
    { label: "Email", key: "email" },
    { label: "Role", render: (r) => <Badge tone={ROLE_TONE[r.role] || "gray"}>{cap(r.role)}</Badge> },
    { label: "Doctor profile", key: "doctor.name" },
    { label: "Account", render: (r) => <Badge tone={r.active === false ? "gray" : "green"}>{r.active === false ? "Disabled" : "Active"}</Badge> },
  ],
  fields: [
    { name: "name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "role", label: "Role", required: true, options: ["admin", "doctor", "nurse", "receptionist", "pharmacist"] },
    {
      name: "doctor", label: "Doctor profile", optionsFrom: "doctors",
      hideWhen: (u, form) => form.role !== "doctor", requiredWhen: (form) => form.role === "doctor",
    },
    { name: "password", label: "Password", type: "password", requiredOnCreate: true, hint: "Leave blank to keep the current password." },
    { name: "active", label: "Account is active (can sign in)", type: "checkbox", defaultValue: true },
  ],
};

const labReports = {
  endpoint: "lab-reports", title: "Lab Reports", singular: "lab report",
  columns: [
    { label: "Test", render: (r) => <span className="font-semibold">{r.testName}</span> },
    { label: "Patient", key: "patient.name" },
    { label: "Requested by", key: "doctor.name" },
    { label: "Requested", render: (r) => fmtDate(r.requestedDate) },
    { label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { label: "Result date", render: (r) => (r.resultDate ? fmtDate(r.resultDate) : "—") },
  ],
  fields: [
    { name: "patient", label: "Patient", required: true, optionsFrom: "patients" },
    { name: "doctor", label: "Requested by (doctor)", required: true, optionsFrom: "doctors", hideWhen: (u) => u?.role === "doctor" && Boolean(u?.doctor) },
    { name: "testName", label: "Test name", required: true },
    { name: "status", label: "Status", options: ["requested", "in_progress", "completed"] },
    { name: "requestedDate", label: "Date requested", type: "date", defaultToday: true },
    { name: "resultDate", label: "Result date", type: "date" },
    { name: "result", label: "Result (patients see this once the status is Completed)", type: "textarea" },
    { name: "notes", label: "Remarks", type: "textarea" },
  ],
};

const inventory = {
  endpoint: "inventory", title: "Inventory", singular: "item",
  columns: [
    { label: "Item", render: (r) => <span className="font-semibold">{r.name}</span> },
    { label: "Category", render: (r) => cap((r.category || "").replace("_", " ")) },
    { label: "In stock", render: (r) => `${r.quantity}${r.unit ? " " + r.unit : ""}` },
    { label: "Reorder level", key: "reorderLevel" },
    { label: "Location", key: "location" },
    { label: "Stock status", render: (r) => <Badge tone={r.quantity <= r.reorderLevel ? "pink" : "green"}>{r.quantity <= r.reorderLevel ? "Low stock" : "OK"}</Badge> },
  ],
  fields: [
    { name: "name", label: "Item name", required: true },
    { name: "category", label: "Category", options: ["medical_supplies", "equipment", "consumables", "cleaning", "other"] },
    { name: "quantity", label: "Quantity in stock", type: "number" },
    { name: "unit", label: "Unit (boxes, pcs, bottles...)" },
    { name: "reorderLevel", label: "Reorder level", type: "number" },
    { name: "supplier", label: "Supplier" },
    { name: "location", label: "Storage location" },
  ],
};

// key= forces a fresh page (state reset) when moving between resources
export const PatientsPage = () => <ResourcePage key="patients" config={patients} />;
export const AppointmentsPage = () => <ResourcePage key="appointments" config={appointments} />;
export const DoctorsPage = () => <ResourcePage key="doctors" config={doctors} />;
export const DepartmentsPage = () => <ResourcePage key="departments" config={departments} />;
export const BedsPage = () => <ResourcePage key="beds" config={beds} />;
export const RecordsPage = () => <ResourcePage key="records" config={records} />;
export const StaffPage = () => <ResourcePage key="users" config={staffUsers} />;
export const LabReportsPage = () => <ResourcePage key="lab-reports" config={labReports} />;
export const InventoryPage = () => <ResourcePage key="inventory" config={inventory} />;
export const PharmacyPage = () => <ResourcePage key="medicines" config={medicines} />;
