import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth, homePath, STAFF_ROLES } from "./context/AuthContext";

import Layout from "./components/Layout";
import PublicLayout from "./components/PublicLayout";
import PublicHome from "./pages/PublicHome";
import Login from "./pages/Login";
import Register from "./pages/Register";

import Dashboard from "./pages/Dashboard";
import DoctorHome from "./pages/DoctorHome";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import {
  PatientsPage, AppointmentsPage, DoctorsPage, DepartmentsPage, BedsPage, PharmacyPage, RecordsPage, StaffPage, LabReportsPage, InventoryPage,
} from "./pages/resources";

import PortalLayout from "./pages/portal/PortalLayout";
import PortalHome from "./pages/portal/PortalHome";
import BookAppointment from "./pages/portal/BookAppointment";
import MyAppointments from "./pages/portal/MyAppointments";
import MyRecords from "./pages/portal/MyRecords";
import MyLabResults from "./pages/portal/MyLabResults";
import MyBills from "./pages/portal/MyBills";
import Billing from "./pages/Billing";
import Profile from "./pages/portal/Profile";

// Not signed in -> /login (and come back after). Wrong role -> that user's own home.
function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (!roles.includes(user.role)) return <Navigate to={homePath(user)} replace />;
  return children;
}

// Role-limited pages: other staff roles are sent back to the dashboard
function RolesOnly({ roles, children }) {
  const { user } = useAuth();
  return roles.includes(user?.role) ? children : <Navigate to="/dashboard" replace />;
}

// Doctors get their own workspace at /dashboard; everyone else sees the hospital-wide one
function DashboardRouter() {
  const { user } = useAuth();
  return user?.role === "doctor" ? <DoctorHome /> : <Dashboard />;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  return user?.role === "admin" ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* 1. Public: anyone */}
      <Route element={<PublicLayout />}>
        <Route index element={<PublicHome />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* 2. Patient portal */}
        <Route path="portal" element={<RequireRole roles={["patient"]}><PortalLayout /></RequireRole>}>
          <Route index element={<PortalHome />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="appointments" element={<MyAppointments />} />
          <Route path="records" element={<MyRecords />} />
          <Route path="lab-results" element={<MyLabResults />} />
          <Route path="bills" element={<MyBills />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      {/* 3. Staff / admin */}
      <Route element={<RequireRole roles={STAFF_ROLES}><Layout /></RequireRole>}>
        <Route path="dashboard" element={<DashboardRouter />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="records" element={<RecordsPage />} />
        <Route path="lab-reports" element={<LabReportsPage />} />
        <Route path="billing" element={<RolesOnly roles={["admin", "receptionist"]}><Billing /></RolesOnly>} />
        <Route path="doctors" element={<DoctorsPage />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="beds" element={<BedsPage />} />
        <Route path="pharmacy" element={<PharmacyPage />} />
        <Route path="staff" element={<AdminOnly><StaffPage /></AdminOnly>} />
        <Route path="inventory" element={<RolesOnly roles={["admin", "pharmacist", "nurse", "doctor"]}><InventoryPage /></RolesOnly>} />
        <Route path="reports" element={<AdminOnly><Reports /></AdminOnly>} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
