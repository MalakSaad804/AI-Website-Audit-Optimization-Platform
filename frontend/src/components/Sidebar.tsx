import {
  LayoutDashboard,
  ScanSearch,
  Globe,
  History,
  FileText,
  Bot,
  Settings,
  X,
  Sparkles,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import {
  NavLink,
  useNavigate,
} from "react-router-dom";

import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  {
    name: "Overview",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    name: "New Audit",
    path: "/audit",
    icon: ScanSearch,
  },
  {
    name: "My Websites",
    path: "/websites",
    icon: Globe,
  },
  {
    name: "Audit History",
    path: "/history",
    icon: History,
  },
  {
    name: "Reports",
    path: "/reports",
    icon: FileText,
  },
  {
    name: "AI Assistant",
    path: "/assistant",
    icon: Bot,
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

function Sidebar({
  isOpen,
  onClose,
}: SidebarProps) {
  const navigate = useNavigate();

  const { user, isAdmin, logout } = useAuth();

  // Role-based navigation
  const navigationItems = isAdmin
    ? [
        {
          name: "Admin Dashboard",
          path: "/admin",
          icon: ShieldCheck,
        },
        ...menuItems,
      ]
    : menuItems;

  // Logout functionality
  const handleLogout = () => {
    logout();

    onClose();

    toast.success("Logged out successfully!");

    navigate("/login", {
      replace: true,
    });
  };

  return (
    <>
      {/* Mobile Overlay */}

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Main Sidebar */}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-dvh w-64 flex-col border-r border-[#243554] bg-[#0b1427] text-white transition-transform duration-300
        ${
          isOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }
        lg:translate-x-0`}
      >

        {/* Logo Section */}

        <div className="flex h-24 shrink-0 items-center gap-3 border-b border-[#243554] px-5">

          <div className="rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 p-3 shadow-lg shadow-blue-500/20">

            <ScanSearch size={25} />

          </div>

          <div>

            <h1 className="text-xl font-bold">
              Audit
              <span className="text-blue-400">
                AI
              </span>
            </h1>

            <p className="text-xs text-slate-400">
              Intelligence Platform
            </p>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="ml-auto text-slate-400 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >

            <X size={20} />

          </button>

        </div>

        {/* Navigation Section */}

        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-3"
        >

          {/* Workspace Title */}

          <p className="mb-4 mt-2 px-3 text-[11px] font-semibold tracking-widest text-slate-400">

            {isAdmin
              ? "ADMIN WORKSPACE"
              : "USER WORKSPACE"}

          </p>

          {/* Navigation Links */}

          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-all duration-200
                  ${
                    isActive
                      ? "border-blue-400/30 bg-blue-500/15 text-blue-300"
                      : "border-transparent text-slate-300 hover:border-blue-400/10 hover:bg-blue-500/5 hover:text-white"
                  }`
                }
              >

                {({ isActive }) => (
                  <>

                    {/* Active Page Indicator */}

                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-blue-400" />
                    )}

                    <Icon
                      size={20}
                      className={`shrink-0 transition-transform group-hover:scale-110 ${
                        isActive
                          ? "text-blue-400"
                          : ""
                      }`}
                    />

                    <span className="flex-1">
                      {item.name}
                    </span>

                    {/* Admin Label */}

                    {item.path === "/admin" && (
                      <span className="rounded-md border border-blue-400/20 bg-blue-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-blue-300">

                        ADMIN

                      </span>
                    )}

                  </>
                )}

              </NavLink>
            );
          })}

        </nav>

        {/* Bottom Section */}

        <div className="shrink-0 space-y-3 border-t border-[#243554] p-3">

          {/* AI Intelligence Card */}

          <div className="hidden rounded-xl border border-blue-400/20 bg-blue-500/5 p-3 xl:block">

            <div className="flex items-center gap-2 text-blue-300">

              <Sparkles size={18} />

              <p className="text-sm font-semibold">
                AI Intelligence
              </p>

            </div>

            <p className="mt-2 text-xs leading-5 text-slate-400">
              Discover smarter ways to optimize
              your website.
            </p>

          </div>

          {/* Account Information */}

          <div className="flex items-center gap-2 px-3 py-1">

            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />

            <p className="truncate text-xs text-slate-400">

              {user?.name || "Account"}

            </p>

            <span className="ml-auto text-[10px] font-semibold uppercase text-blue-400">

              {isAdmin ? "Admin" : "User"}

            </span>

          </div>

          {/* Logout Button */}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl border border-red-400/10 bg-red-500/5 px-4 py-3 text-sm font-medium text-red-400 transition-all hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-300"
          >

            <LogOut size={19} />

            Logout

          </button>

          {/* Version */}

          <p className="text-center text-[11px] text-slate-500">

            AuditAI &bull; Version 1.0

          </p>

        </div>

      </aside>

    </>
  );
}

export default Sidebar;