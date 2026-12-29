import {
  Navigate,
  Outlet,
} from "react-router-dom";

import type { ReactNode } from "react";

import { LoaderCircle } from "lucide-react";

import { useAuth } from "../context/AuthContext";

interface GuestRouteProps {
  children?: ReactNode;
}

function GuestRoute({
  children,
}: GuestRouteProps) {
  const {
    loading,
    isAuthenticated,
    isAdmin,
  } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050b19]">

        <div className="text-center">

          <LoaderCircle
            size={42}
            className="mx-auto animate-spin text-blue-400"
          />

          <p className="mt-4 text-sm text-slate-400">
            Loading your workspace...
          </p>

        </div>

      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to={isAdmin ? "/admin" : "/"}
        replace
      />
    );
  }

  return children ?? <Outlet />;
}

export default GuestRoute;