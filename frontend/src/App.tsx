import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

// Layout
import DashboardLayout from "./layouts/DashboardLayout";

// Pages
import Dashboard from "./pages/Dashboard";
import NewAudit from "./pages/NewAudit";
import Websites from "./pages/Websites";
import History from "./pages/History";
import AuditReport from "./pages/AuditReport";
import Reports from "./pages/Reports";
import AIAssistant from "./pages/AIAssistant";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";

// Route Protection
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";

function App() {
  return (
    <BrowserRouter>

      {/* Global Notifications */}

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#0b1427",
            color: "#ffffff",
            border: "1px solid #243554",
          },
        }}
      />

      <Routes>

        {/* Guest Routes */}

        <Route element={<GuestRoute />}>

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

        </Route>

        {/* Protected Routes */}

        <Route element={<ProtectedRoute />}>

          <Route element={<DashboardLayout />}>

            {/* Dashboard */}

            <Route
              index
              element={<Dashboard />}
            />

            {/* New Audit */}

            <Route
              path="audit"
              element={<NewAudit />}
            />

            {/* My Websites */}

            <Route
              path="websites"
              element={<Websites />}
            />

            {/* Audit History */}

            <Route
              path="history"
              element={<History />}
            />

            {/* Individual Audit Report */}

            <Route
              path="history/:auditId"
              element={<AuditReport />}
            />

            {/* Reports Center */}

            <Route
              path="reports"
              element={<Reports />}
            />

            {/* AI Assistant */}

            <Route
              path="assistant"
              element={<AIAssistant />}
            />

            {/* Account Settings */}

            <Route
              path="settings"
              element={<Settings />}
            />

            {/* Admin Only */}

            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["admin"]}
                />
              }
            >

              <Route
                path="admin"
                element={<AdminDashboard />}
              />

            </Route>

          </Route>

        </Route>

        {/* Unknown Routes */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>

    </BrowserRouter>
  );
}

export default App;
