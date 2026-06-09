import { Routes, Route } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import ReconApproval from "./pages/ReconApproval";
import DataUpload from "./pages/DataUpload";
import ManualRecon from "./pages/ManualRecon";
import Reports from "./pages/Reports/Reports";
import BankBalance from "./pages/BankBalance";
import Settings from "./pages/Settings";
import AutoReconcile from "./pages/AutoReconcile";
import Login from "./pages/auth/Login";
import ReconApprovalDetail from "./pages/ReconApprovalDetail";
import ProtectedRoute from "./pages/auth/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />

      {/* Maker + Checker + Admin */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["Maker", "Checker", "Admin"]} />
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/data-upload" element={<DataUpload />} />
        <Route path="/manual-recon" element={<ManualRecon />} />
        <Route path="/recon-approval" element={<ReconApproval />} />
        <Route
          path="/recon-approval/:batchId"
          element={<ReconApprovalDetail />}
        />
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/bank" element={<Reports />} />
        <Route path="/reports/core" element={<Reports />} />
        <Route path="/reports/brs" element={<Reports />} />
        <Route path="/bank-balance" element={<BankBalance />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      {/* Checker + Admin only */}
      <Route element={<ProtectedRoute allowedRoles={["Checker", "Admin"]} />}>
        <Route path="/auto-reconcile" element={<AutoReconcile />} />
      </Route>

      {/* Unauthorized page */}
      <Route
        path="/unauthorized"
        element={
          <div className="flex h-screen items-center justify-center text-slate-500 text-lg font-semibold">
            403 — You don't have permission to access this page.
          </div>
        }
      />
    </Routes>
  );
}
