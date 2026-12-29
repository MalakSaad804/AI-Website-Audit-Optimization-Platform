import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import type { ReactNode } from "react";

import {
  LoaderCircle,
  ShieldAlert,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  children?: ReactNode;
  allowedRoles?: ("user" | "admin")[];
}

function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const {
    user,
    loading,
    isAuthenticated,
  } = useAuth();

  const location = useLocation();

  // Authentication loading
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050b19]">

        <div className="text-center">

          <LoaderCircle
            size={42}
            className="mx-auto animate-spin text-blue-400"
          />

          <h2 className="mt-5 text-xl font-semibold text-white">
            Verifying Session
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Securing your workspace...
          </p>

        </div>

      </div>
    );
  }

  // Redirect unauthenticated users
  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  // Role-based access control
  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050b19] p-6">

        <div className="premium-card max-w-md p-8 text-center">

          <ShieldAlert
            size={55}
            className="mx-auto text-red-400"
          />

          <h1 className="mt-5 text-2xl font-bold text-white">
            Access Denied
          </h1>

          <p className="mt-3 text-sm text-slate-400">
            You do not have permission to access
            this page.
          </p>

          <a
            href="/"
            className="premium-button mt-6 inline-block px-6 py-3 text-white"
          >
            Back to Dashboard
          </a>

        </div>

      </div>
    );
  }

  return children ?? <Outlet />;
}

export default ProtectedRoute;