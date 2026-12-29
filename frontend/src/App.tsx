import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import NewAudit from "./pages/NewAudit";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";

import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";

interface PlaceholderProps {
  title: string;
  description: string;
}

function Placeholder({
  title,
  description,
}: PlaceholderProps) {
  return (
    <section className="premium-card p-6">

      <h1 className="text-2xl font-bold text-white">
        {title}
      </h1>

      <p className="mt-3 text-slate-300">
        {description}
      </p>

    </section>
  );
}

function App() {
  return (
    <BrowserRouter>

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

            <Route
              index
              element={<Dashboard />}
            />

            <Route
              path="audit"
              element={<NewAudit />}
            />

            <Route
              path="websites"
              element={
                <Placeholder
                  title="My Websites"
                  description="Your saved websites will appear here."
                />
              }
            />

            <Route
              path="history"
              element={
                <Placeholder
                  title="Audit History"
                  description="Your previous audits will appear here."
                />
              }
            />

            <Route
              path="reports"
              element={
                <Placeholder
                  title="Reports"
                  description="View and download your audit reports."
                />
              }
            />

            <Route
              path="assistant"
              element={
                <Placeholder
                  title="AI Assistant"
                  description="Get AI-powered website recommendations."
                />
              }
            />

            <Route
              path="settings"
              element={
                <Placeholder
                  title="Settings"
                  description="Manage your account and preferences."
                />
              }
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