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
    { name: "admitted", label: "Currently admitted", type: "checkbox" },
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
    { name: "patient", label: "Patient", optionsFrom: "patients" },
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

// key= forces a fresh page (state reset) when moving between resources
export const PatientsPage = () => <ResourcePage key="patients" config={patients} />;
export const AppointmentsPage = () => <ResourcePage key="appointments" config={appointments} />;
export const DoctorsPage = () => <ResourcePage key="doctors" config={doctors} />;
export const DepartmentsPage = () => <ResourcePage key="departments" config={departments} />;
export const BedsPage = () => <ResourcePage key="beds" config={beds} />;
export const PharmacyPage = () => <ResourcePage key="medicines" config={medicines} />;
