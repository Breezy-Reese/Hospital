import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ComingSoon from "./pages/ComingSoon";
import {
  PatientsPage, AppointmentsPage, DoctorsPage, DepartmentsPage, BedsPage, PharmacyPage,
} from "./pages/resources";

function Protected({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

const SOON = [
  ["billing", "Billing"], ["lab-reports", "Lab Reports"], ["inventory", "Inventory"],
  ["staff", "Staff"], ["reports", "Reports"], ["settings", "Settings"],
];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="doctors" element={<DoctorsPage />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="beds" element={<BedsPage />} />
        <Route path="pharmacy" element={<PharmacyPage />} />
        {SOON.map(([path, title]) => (
          <Route key={path} path={path} element={<ComingSoon title={title} />} />
        ))}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
