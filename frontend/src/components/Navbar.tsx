import { useEffect, useRef, useState } from "react";

import {
  Menu,
  ScanSearch,
  ChevronRight,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
  ShieldCheck,
  CircleCheck,
} from "lucide-react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import { motion, AnimatePresence } from "motion/react";

import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

interface NavbarProps {
  onMenuClick: () => void;
}

const pageTitles: Record<string, string> = {
  "/": "Overview",
  "/audit": "New Audit",
  "/websites": "My Websites",
  "/history": "Audit History",
  "/reports": "Reports",
  "/assistant": "AI Assistant",
  "/settings": "Settings",
  "/admin": "Admin Dashboard",
};

function Navbar({ onMenuClick }: NavbarProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const { user, logout, isAdmin } = useAuth();

  const [dropdownOpen, setDropdownOpen] =
    useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const title =
    pageTitles[location.pathname] || "AuditAI";

  // Generate user initials
  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name.charAt(0).toUpperCase())
      .join("") || "U";

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(
          event.target as Node
        )
      ) {
        setDropdownOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  // Navigate to another page
  const handleNavigate = (path: string) => {
    setDropdownOpen(false);
    navigate(path);
  };

  // Logout functionality
  const handleLogout = () => {
    setDropdownOpen(false);

    logout();

    toast.success("Logged out successfully!");

    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#243554] bg-[#0b1427]/95 px-4 backdrop-blur-xl sm:px-7">

      {/* Left Section */}

      <div className="flex min-w-0 items-center gap-3">

        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-blue-400 transition hover:bg-blue-500/10 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={24} />
        </button>

        <ScanSearch
          size={23}
          className="hidden shrink-0 text-blue-400 sm:block"
        />

        <span className="hidden text-sm text-slate-400 md:block">
          Workspace
        </span>

        <ChevronRight
          size={16}
          className="hidden text-slate-500 md:block"
        />

        <h2 className="truncate text-lg font-semibold text-white">
          {title}
        </h2>

      </div>

      {/* Right Section */}

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">

        {/* Active Session */}

        {user && (
          <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 md:flex">

            <span className="relative flex h-2 w-2">

              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />

              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />

            </span>

            <span className="text-xs font-medium text-emerald-300">
              Active Session
            </span>

          </div>
        )}

        {/* User Profile */}

        <div
          ref={dropdownRef}
          className="relative border-l border-[#243554] pl-3 sm:pl-4"
        >

          <button
            type="button"
            onClick={() =>
              setDropdownOpen((previous) => !previous)
            }
            aria-label="Open user profile"
            aria-expanded={dropdownOpen}
            className="flex items-center gap-3 rounded-xl p-1 transition hover:bg-blue-500/10"
          >

            {/* User Avatar */}

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-lg shadow-blue-500/20">

              {initials}

            </div>

            {/* User Name and Role */}

            <div className="hidden text-left sm:block">

              <p className="max-w-[150px] truncate text-sm font-semibold text-white">
                {user?.name || "User"}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {isAdmin ? "Administrator" : "User Account"}
              </p>

            </div>

            <ChevronDown
              size={17}
              className={`text-slate-400 transition-transform ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />

          </button>

          {/* Animated Profile Dropdown */}

          <AnimatePresence>

            {dropdownOpen && (
              <motion.div
                initial={{
                  opacity: 0,
                  y: -8,
                  scale: 0.96,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                }}
                exit={{
                  opacity: 0,
                  y: -8,
                  scale: 0.96,
                }}
                transition={{ duration: 0.18 }}
                className="absolute right-0 top-full z-50 mt-4 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#243554] bg-[#0b1427] shadow-2xl shadow-black/40"
              >

                {/* Profile Information */}

                <div className="border-b border-[#243554] bg-blue-500/5 p-5">

                  <div className="flex items-center gap-3">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 font-bold text-white">

                      {initials}

                    </div>

                    <div className="min-w-0">

                      <h3 className="truncate text-sm font-bold text-white">
                        {user?.name || "User"}
                      </h3>

                      <p className="mt-1 truncate text-xs text-slate-400">
                        {user?.email}
                      </p>

                    </div>

                  </div>

                  <div className="mt-4 flex items-center gap-2">

                    <CircleCheck
                      size={15}
                      className="text-emerald-400"
                    />

                    <span className="text-xs font-medium text-emerald-300">
                      Active Account
                    </span>

                    <span className="ml-auto rounded-md border border-blue-400/20 bg-blue-500/10 px-2 py-1 text-xs capitalize text-blue-300">
                      {user?.role || "user"}
                    </span>

                  </div>

                </div>

                {/* Dropdown Navigation */}

                <div className="space-y-1 p-2">

                  <button
                    type="button"
                    onClick={() =>
                      handleNavigate("/settings")
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-300 transition hover:bg-blue-500/10 hover:text-white"
                  >

                    <UserRound
                      size={19}
                      className="text-blue-400"
                    />

                    My Profile

                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleNavigate("/settings")
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-300 transition hover:bg-blue-500/10 hover:text-white"
                  >

                    <Settings
                      size={19}
                      className="text-blue-400"
                    />

                    Settings

                  </button>

                  {/* Admin Only */}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        handleNavigate("/admin")
                      }
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-300 transition hover:bg-blue-500/10 hover:text-white"
                    >

                      <ShieldCheck
                        size={19}
                        className="text-blue-400"
                      />

                      Admin Dashboard

                    </button>
                  )}

                </div>

                {/* Logout Button */}

                <div className="border-t border-[#243554] p-2">

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300"
                  >

                    <LogOut size={19} />

                    Logout

                  </button>

                </div>

              </motion.div>
            )}

          </AnimatePresence>

        </div>

      </div>

    </header>
  );
}

export default Navbar;