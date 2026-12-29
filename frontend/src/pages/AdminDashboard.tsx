import { useCallback, useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  TriangleAlert,
  UserRound,
  LockKeyhole,
  Activity,
  X,
} from "lucide-react";

import { motion, AnimatePresence } from "motion/react";

import axios from "axios";
import toast from "react-hot-toast";

import backendApi from "../api/backendApi";
import AnimatedCard from "../components/AnimatedCard";

import type { User } from "../types/auth";

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalAdmins: number;
  regularUsers: number;
}

interface StatsResponse {
  success: boolean;
  stats: AdminStats;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface UsersResponse {
  success: boolean;
  users: User[];
  pagination: Pagination;
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      "Unable to connect to the server."
    );
  }

  return "Something went wrong. Please try again.";
}

function formatDate(value?: string | null) {
  if (!value) return "Never";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function AdminDashboard() {
  const [stats, setStats] =
    useState<AdminStats | null>(null);

  const [users, setUsers] = useState<User[]>([]);

  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] =
    useState<Pagination>({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });

  const [selectedUser, setSelectedUser] =
    useState<User | null>(null);

  const [updating, setUpdating] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  // Fetch real admin statistics
  useEffect(() => {
    const controller = new AbortController();

    const fetchStats = async () => {
      setStatsLoading(true);
      setStatsError("");

      try {
        const response =
          await backendApi.get<StatsResponse>(
            "/admin/stats",
            { signal: controller.signal }
          );

        if (!controller.signal.aborted) {
          setStats(response.data.stats);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setStatsError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setStatsLoading(false);
        }
      }
    };

    void fetchStats();

    return () => controller.abort();
  }, [refreshKey]);

  // Fetch real users
  useEffect(() => {
    const controller = new AbortController();

    const fetchUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const response =
          await backendApi.get<UsersResponse>(
            "/admin/users",
            {
              signal: controller.signal,

              params: {
                page,
                limit: 10,
                search: debouncedSearch,
                role: role === "all" ? undefined : role,
                status:
                  status === "all" ? undefined : status,
              },
            }
          );

        if (controller.signal.aborted) return;

        const lastPage = Math.max(
          1,
          response.data.pagination.totalPages
        );

        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setUsers(response.data.users);
        setPagination(response.data.pagination);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchUsers();

    return () => controller.abort();
  }, [
    page,
    debouncedSearch,
    role,
    status,
    refreshKey,
  ]);

  const refreshData = useCallback(() => {
    setRefreshKey((previous) => previous + 1);
  }, []);

  // Activate or deactivate user
  const handleUpdateStatus = async () => {
    if (!selectedUser || updating) return;

    setUpdating(true);

    try {
      const response = await backendApi.patch(
        `/admin/users/${selectedUser._id}/status`,
        {
          isActive: !selectedUser.isActive,
        }
      );

      toast.success(response.data.message);

      setSelectedUser(null);

      refreshData();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUpdating(false);
    }
  };

  const statistics = [
    {
      title: "Total Users",
      value: stats?.totalUsers,
      icon: Users,
      description: "Registered platform accounts",
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Active Users",
      value: stats?.activeUsers,
      icon: UserCheck,
      description: "Currently enabled accounts",
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
    },
    {
      title: "Inactive Users",
      value: stats?.inactiveUsers,
      icon: UserX,
      description: "Disabled platform accounts",
      color: "text-red-400",
      background: "bg-red-500/10",
    },
    {
      title: "Total Admins",
      value: stats?.totalAdmins,
      icon: ShieldCheck,
      description: "Protected administrator accounts",
      color: "text-violet-400",
      background: "bg-violet-500/10",
    },
  ];

  const activePercentage =
    stats && stats.totalUsers > 0
      ? Math.round(
          (stats.activeUsers / stats.totalUsers) * 100
        )
      : 0;

  return (
    <div className="space-y-7">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
            <ShieldCheck size={18} />
            Administration Center
          </div>

          <h1 className="mt-2 text-3xl font-bold text-white">
            Admin Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor and manage your AuditAI platform.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshData}
          disabled={loading || statsLoading || updating}
          className="premium-button flex items-center gap-2 px-5 py-3 text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={
              loading || statsLoading
                ? "animate-spin"
                : ""
            }
          />

          Refresh Data
        </button>

      </div>

      {/* Admin Hero */}

      <section className="premium-hero p-7 sm:p-9">

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
              <ShieldCheck size={16} />
              ADMINISTRATOR WORKSPACE
            </span>

            <h2 className="gradient-text mt-5 text-3xl font-extrabold sm:text-4xl">
              Platform Control Center
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300">
              Manage user accounts, monitor platform
              statistics and control account access
              from a single workspace.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="hidden rounded-3xl border border-blue-400/20 bg-blue-500/10 p-8 sm:block"
          >
            <ShieldCheck
              size={80}
              className="text-blue-400"
            />
          </motion.div>

        </div>

      </section>

      {/* Statistics */}

      {statsError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
        >
          {statsError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <AnimatedCard
              key={stat.title}
              delay={index * 0.08}
              className="p-5"
            >

              <div className="flex items-center justify-between">

                <p className="text-sm font-medium text-slate-300">
                  {stat.title}
                </p>

                <div
                  className={`rounded-xl p-3 ${stat.background} ${stat.color}`}
                >
                  <Icon size={23} />
                </div>

              </div>

              <h3 className="mt-5 text-4xl font-bold text-white">
                {statsLoading
                  ? "..."
                  : statsError
                    ? "—"
                    : stat.value ?? "—"}
              </h3>

              <p className="mt-3 text-xs text-slate-400">
                {stat.description}
              </p>

            </AnimatedCard>
          );
        })}

      </div>

      {/* Account Overview */}

      <section className="premium-card p-6">

        <div className="flex items-center gap-3">

          <Activity
            size={25}
            className="text-blue-400"
          />

          <div>
            <h2 className="text-xl font-bold text-white">
              Account Overview
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Live account distribution
            </p>
          </div>

        </div>

        {stats && !statsError && (
          <div className="mt-6 space-y-5">

            <div className="flex justify-between text-sm">

              <span className="text-slate-300">
                Active Accounts
              </span>

              <span className="font-semibold text-emerald-400">
                {activePercentage}%
              </span>

            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-800">

              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${activePercentage}%`,
                }}
                transition={{ duration: 0.7 }}
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400"
              />

            </div>

            <div className="flex flex-wrap gap-6 text-sm text-slate-400">

              <span>
                Regular Users:{" "}
                <strong className="text-white">
                  {stats.regularUsers}
                </strong>
              </span>

              <span>
                Administrators:{" "}
                <strong className="text-white">
                  {stats.totalAdmins}
                </strong>
              </span>

            </div>

          </div>
        )}

      </section>

      {/* User Management */}

      <section className="premium-card overflow-hidden">

        <div className="p-6">

          <h2 className="text-xl font-bold text-white">
            User Management
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Search, filter and manage registered accounts.
          </p>

          {/* Search and Filters */}

          <div className="mt-6 flex flex-col gap-3 lg:flex-row">

            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#243554] bg-[#080f20] px-4 focus-within:border-blue-500">

              <Search
                size={20}
                className="shrink-0 text-blue-400"
              />

              <input
                type="search"
                value={search}
                maxLength={100}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search by name or email..."
                aria-label="Search users"
                className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-500"
              />

            </div>

            <select
              value={role}
              aria-label="Filter by role"
              onChange={(event) => {
                setRole(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#243554] bg-[#080f20] px-4 py-3 text-sm text-white outline-none"
            >
              <option value="all">All Roles</option>
              <option value="user">Users</option>
              <option value="admin">Admins</option>
            </select>

            <select
              value={status}
              aria-label="Filter by status"
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#243554] bg-[#080f20] px-4 py-3 text-sm text-white outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

          </div>

        </div>

        {/* Loading State */}

        {loading ? (
          <div className="flex flex-col items-center py-16">

            <LoaderCircle
              size={35}
              className="animate-spin text-blue-400"
            />

            <p className="mt-4 text-sm text-slate-400">
              Loading users...
            </p>

          </div>
        ) : error ? (
          <div className="flex flex-col items-center p-10 text-center">

            <TriangleAlert
              size={40}
              className="text-red-400"
            />

            <p role="alert" className="mt-4 text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={refreshData}
              className="premium-button mt-5 px-5 py-3 text-sm"
            >
              Try Again
            </button>

          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center py-16">

            <Users
              size={45}
              className="text-slate-500"
            />

            <h3 className="mt-4 font-semibold text-white">
              No users found
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Try changing your search or filters.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-left text-sm">

              <thead className="border-y border-[#243554] bg-[#101c30] text-xs uppercase tracking-wider text-slate-400">

                <tr>
                  <th className="px-6 py-4">User</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Registered</th>
                  <th className="px-4 py-4">Last Login</th>
                  <th className="px-6 py-4">Action</th>
                </tr>

              </thead>

              <tbody>

                {users.map((user) => {
                  const initials = user.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((name) =>
                      name.charAt(0).toUpperCase()
                    )
                    .join("");

                  return (
                    <tr
                      key={user._id}
                      className="border-b border-[#243554]/60 transition hover:bg-blue-500/5"
                    >

                      <td className="px-6 py-5">

                        <div className="flex items-center gap-3">

                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white">
                            {initials || "U"}
                          </div>

                          <div>
                            <p className="font-semibold text-white">
                              {user.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {user.email}
                            </p>
                          </div>

                        </div>

                      </td>

                      <td className="px-4 py-5">

                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-1.5 text-xs capitalize text-blue-300">

                          {user.role === "admin" ? (
                            <ShieldCheck size={14} />
                          ) : (
                            <UserRound size={14} />
                          )}

                          {user.role}

                        </span>

                      </td>

                      <td className="px-4 py-5">

                        <span
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                            user.isActive
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >

                          <span
                            className={`h-2 w-2 rounded-full ${
                              user.isActive
                                ? "bg-emerald-400"
                                : "bg-red-400"
                            }`}
                          />

                          {user.isActive
                            ? "Active"
                            : "Inactive"}

                        </span>

                      </td>

                      <td className="px-4 py-5 text-xs text-slate-300">
                        {formatDate(user.createdAt)}
                      </td>

                      <td className="px-4 py-5 text-xs text-slate-300">
                        {formatDate(user.lastLogin)}
                      </td>

                      <td className="px-6 py-5">

                        {user.role === "admin" ? (
                          <span className="inline-flex items-center gap-2 text-xs text-slate-400">

                            <LockKeyhole size={15} />

                            Protected

                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={updating}
                            onClick={() =>
                              setSelectedUser(user)
                            }
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                              user.isActive
                                ? "border-red-400/20 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                : "border-emerald-400/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                            }`}
                          >

                            {user.isActive
                              ? "Deactivate"
                              : "Activate"}

                          </button>
                        )}

                      </td>

                    </tr>
                  );
                })}

              </tbody>

            </table>

          </div>
        )}

        {/* Pagination */}

        {!loading && !error && pagination.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 p-6">

            <p className="text-sm text-slate-400">
              Total {pagination.total} matching accounts
            </p>

            <div className="flex items-center gap-3">

              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) => previous - 1)
                }
                className="rounded-lg border border-[#243554] p-2 text-blue-400 disabled:opacity-30"
              >
                <ChevronLeft size={20} />
              </button>

              <span className="text-sm text-slate-300">
                Page {page} of{" "}
                {Math.max(1, pagination.totalPages)}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="rounded-lg border border-[#243554] p-2 text-blue-400 disabled:opacity-30"
              >
                <ChevronRight size={20} />
              </button>

            </div>

          </div>
        )}

      </section>

      {/* Confirmation Modal */}

      <AnimatePresence>

        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm"
          >

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="status-dialog-title"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-[#243554] bg-[#0b1427] p-6 shadow-2xl"
            >

              <div className="flex items-center justify-between">

                <div
                  className={`rounded-xl p-3 ${
                    selectedUser.isActive
                      ? "bg-red-500/10 text-red-400"
                      : "bg-emerald-500/10 text-emerald-400"
                  }`}
                >
                  {selectedUser.isActive ? (
                    <UserX size={27} />
                  ) : (
                    <UserCheck size={27} />
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Close confirmation"
                  disabled={updating}
                  onClick={() => setSelectedUser(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={22} />
                </button>

              </div>

              <h2
                id="status-dialog-title"
                className="mt-5 text-xl font-bold text-white"
              >
                {selectedUser.isActive
                  ? "Deactivate Account?"
                  : "Activate Account?"}
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-400">
                Are you sure you want to{" "}
                {selectedUser.isActive
                  ? "deactivate"
                  : "activate"}{" "}
                the account of{" "}
                <strong className="text-white">
                  {selectedUser.name}
                </strong>
                ?
              </p>

              <div className="mt-6 flex gap-3">

                <button
                  type="button"
                  disabled={updating}
                  onClick={() => setSelectedUser(null)}
                  className="flex-1 rounded-xl border border-[#243554] px-4 py-3 text-sm text-slate-300"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={updating}
                  onClick={handleUpdateStatus}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 ${
                    selectedUser.isActive
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >

                  {updating && (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {updating
                    ? "Updating..."
                    : selectedUser.isActive
                      ? "Deactivate"
                      : "Activate"}

                </button>

              </div>

            </motion.div>

          </motion.div>
        )}

      </AnimatePresence>

    </div>
  );
}

export default AdminDashboard;