import { useEffect, useRef, useState } from "react";

import {
  History as HistoryIcon,
  Globe,
  RefreshCw,
  Plus,
  Clock,
  AlertCircle,
  LoaderCircle,
  ClipboardList,
  CalendarDays,
  ShieldCheck,
  Activity,
  Search,
  ListFilter,
  RotateCcw,
  SearchX,
  ChevronLeft,
  ChevronRight,
  Trash2,
  AlertTriangle,
  X,
} from "lucide-react";

import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import auditApi, {
  getAuditErrorMessage,
} from "../api/auditApi";

import type {
  AuditHistoryItem,
  AuditStatus,
  AuditPagination,
} from "../types/audit";

// ==========================================
// Types and Constants
// ==========================================

type StatusFilter = AuditStatus | "all";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

const statusOptions: {
  value: StatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All Statuses" },
  { value: "completed", label: "Completed" },
  { value: "partial", label: "Partial" },
  { value: "failed", label: "Failed" },
  { value: "pending", label: "Pending" },
  { value: "running", label: "Running" },
  { value: "cancelled", label: "Cancelled" },
];

const statusStyles: Record<AuditStatus, string> = {
  completed: "bg-green-500/15 text-green-400",
  partial: "bg-yellow-500/15 text-yellow-400",
  pending: "bg-slate-500/15 text-slate-300",
  running: "bg-blue-500/15 text-blue-400",
  failed: "bg-red-500/15 text-red-400",
  cancelled: "bg-slate-500/15 text-slate-400",
};

const finishedStatuses: AuditStatus[] = [
  "completed",
  "partial",
  "failed",
  "cancelled",
];

const paginationButtonClass =
  "flex min-h-11 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/40 px-3 py-2 text-sm text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40";

// ==========================================
// Utility Functions
// ==========================================

function getScoreColor(score: number | null) {
  if (score === null) return "text-slate-400";
  if (score >= 90) return "text-green-400";
  if (score >= 70) return "text-blue-400";
  if (score >= 50) return "text-yellow-400";

  return "text-red-400";
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "N/A";
  }

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(duration?: number | null) {
  if (
    duration == null ||
    !Number.isFinite(duration)
  ) {
    return "N/A";
  }

  return `${(duration / 1000).toFixed(2)}s`;
}

function getVisiblePages(
  currentPage: number,
  totalPages: number
) {
  const maxVisible = 5;

  const start = Math.max(
    1,
    Math.min(
      currentPage - 2,
      totalPages - maxVisible + 1
    )
  );

  const end = Math.min(
    totalPages,
    start + maxVisible - 1
  );

  return Array.from(
    {
      length: Math.max(0, end - start + 1),
    },
    (_, index) => start + index
  );
}

// ==========================================
// History Page
// ==========================================

function History() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = (searchParams.get("search") ?? "").trim().slice(0, 100);

  // ========================================
  // Audit States
  // ========================================

  const [audits, setAudits] =
    useState<AuditHistoryItem[]>([]);

  const [pagination, setPagination] =
    useState<AuditPagination | null>(null);

  const [totalAudits, setTotalAudits] =
    useState<number | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // Search and Filter States
  // ========================================

  const [search, setSearch] =
    useState(initialSearch);

  const [debouncedSearch, setDebouncedSearch] =
    useState(initialSearch);

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  // ========================================
  // Pagination States
  // ========================================

  const [page, setPage] =
    useState(1);

  const [limit, setLimit] =
    useState(10);

  // ========================================
  // Delete Audit States
  // ========================================

  const [selectedAudit, setSelectedAudit] =
    useState<AuditHistoryItem | null>(null);

  const [deleting, setDeleting] =
    useState(false);

  const [deleteError, setDeleteError] =
    useState("");

  const deleteLockRef = useRef(false);

  const deleteDialogRef =
    useRef<HTMLDialogElement>(null);

  const cancelButtonRef =
    useRef<HTMLButtonElement>(null);

  const mountedRef = useRef(true);

  // ========================================
  // Derived Values
  // ========================================

  const hasFilters =
    search.trim() !== "" ||
    statusFilter !== "all";

  const isDebouncing =
    search.trim() !== debouncedSearch;

  const isBusy =
    loading || isDebouncing || deleting;

  const totalPages = Math.max(
    1,
    pagination?.totalPages ?? 1
  );

  const matchingAudits =
    pagination?.total ?? 0;

  const firstRecord =
    audits.length > 0
      ? ((pagination?.page ?? page) - 1) *
          (pagination?.limit ?? limit) + 1
      : 0;

  const lastRecord =
    audits.length > 0
      ? firstRecord + audits.length - 1
      : 0;

  const visiblePages = getVisiblePages(
    page,
    totalPages
  );

  // ========================================
  // Component Lifecycle
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ========================================
  // Delete Dialog Management
  // ========================================

  useEffect(() => {
    const dialog = deleteDialogRef.current;

    if (!dialog) return;

    if (selectedAudit) {
      if (!dialog.open) {
        dialog.showModal();
        cancelButtonRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selectedAudit]);

  // ========================================
  // Debounced Search
  // ========================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalizedSearch = search.trim();

      if (normalizedSearch !== debouncedSearch) {
        setPage(1);
        setLoading(true);
        setDebouncedSearch(normalizedSearch);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [search, debouncedSearch]);

  // ========================================
  // Fetch Total Audit Count
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTotalAudits() {
      try {
        const response =
          await auditApi.getAuditStats(
            controller.signal
          );

        if (!controller.signal.aborted) {
          setTotalAudits(
            response.stats.totalAudits
          );
        }
      } catch {
        if (!controller.signal.aborted) {
          setTotalAudits(null);
        }
      }
    }

    void fetchTotalAudits();

    return () => controller.abort();
  }, [refreshKey]);

  // ========================================
  // Fetch Paginated Audit Records
  // ========================================

  useEffect(() => {
    if (isDebouncing) {
      return;
    }

    const controller = new AbortController();

    async function fetchAudits() {
      let correctingPage = false;

      try {
        setLoading(true);
        setError("");

        const response =
          await auditApi.getAudits(
            {
              page,
              limit,
              search: debouncedSearch,
              status: statusFilter,
            },
            controller.signal
          );

        if (controller.signal.aborted) {
          return;
        }

        const availablePages = Math.max(
          1,
          response.pagination.totalPages
        );

        if (page > availablePages) {
          correctingPage = true;
          setPage(availablePages);
          return;
        }

        setAudits(response.audits);
        setPagination(response.pagination);

        if (
          !debouncedSearch &&
          statusFilter === "all"
        ) {
          setTotalAudits(
            response.pagination.total
          );
        }
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        setAudits([]);
        setPagination(null);

        setError(
          getAuditErrorMessage(requestError)
        );
      } finally {
        if (
          !controller.signal.aborted &&
          !correctingPage
        ) {
          setLoading(false);
        }
      }
    }

    void fetchAudits();

    return () => controller.abort();
  }, [
    page,
    limit,
    debouncedSearch,
    statusFilter,
    refreshKey,
    isDebouncing,
  ]);

  // ========================================
  // History Actions
  // ========================================

  function refreshHistory() {
    setLoading(true);

    setRefreshKey(
      (previous) => previous + 1
    );
  }

  function resetFilters() {
    if (
      debouncedSearch !== "" ||
      statusFilter !== "all" ||
      page !== 1 ||
      isDebouncing
    ) {
      setLoading(true);
    }

    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  function handleStatusChange(
    value: StatusFilter
  ) {
    if (value === statusFilter) return;

    setLoading(true);
    setStatusFilter(value);
    setPage(1);
  }

  function handleLimitChange(
    value: number
  ) {
    if (
      !PAGE_SIZE_OPTIONS.includes(value) ||
      value === limit
    ) {
      return;
    }

    setLoading(true);
    setLimit(value);
    setPage(1);
  }

  function handlePageChange(
    nextPage: number
  ) {
    if (
      isBusy ||
      nextPage < 1 ||
      nextPage > totalPages ||
      nextPage === page
    ) {
      return;
    }

    setLoading(true);
    setPage(nextPage);
  }

  // ========================================
  // Open Delete Confirmation
  // ========================================

  function openDeleteModal(
    audit: AuditHistoryItem
  ) {
    if (
      deleteLockRef.current ||
      isBusy
    ) {
      return;
    }

    if (!finishedStatuses.includes(audit.status)) {
      toast.error(
        "Active audits cannot be deleted."
      );

      return;
    }

    setDeleteError("");
    setSelectedAudit(audit);
  }

  // ========================================
  // Close Delete Confirmation
  // ========================================

  function closeDeleteModal() {
    if (deleteLockRef.current) {
      return;
    }

    setSelectedAudit(null);
    setDeleteError("");
  }

  // ========================================
  // Confirm Delete Audit
  // ========================================

  async function handleDeleteAudit() {
    if (
      !selectedAudit ||
      deleteLockRef.current
    ) {
      return;
    }

    if (
      !finishedStatuses.includes(
        selectedAudit.status
      )
    ) {
      setDeleteError(
        "Active audits cannot be deleted."
      );

      return;
    }

    const auditId = selectedAudit._id;

    deleteLockRef.current = true;

    setDeleting(true);
    setDeleteError("");

    try {
      const response =
        await auditApi.deleteAudit(auditId);

      if (!response.success) {
        throw new Error(
          response.message ||
            "Unable to delete audit."
        );
      }

      if (!mountedRef.current) {
        return;
      }

      toast.success(
        response.message ||
          "Audit deleted successfully."
      );

      setSelectedAudit(null);

      // Refresh records and statistics.
      // Existing pagination logic automatically
      // corrects an invalid last page.

      refreshHistory();
    } catch (requestError) {
      if (!mountedRef.current) {
        return;
      }

      const message =
        getAuditErrorMessage(requestError);

      setDeleteError(message);
      toast.error(message);
    } finally {
      deleteLockRef.current = false;

      if (mountedRef.current) {
        setDeleting(false);
      }
    }
  }

  // ========================================
  // Render
  // ========================================

  return (
    <div className="min-w-0 space-y-6">

      {/* Page Header */}

      <section className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <div className="flex items-center gap-3">

            <div className="shrink-0 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3">
              <HistoryIcon
                size={26}
                className="text-blue-400"
              />
            </div>

            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Audit History
            </h1>

          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Explore your previously analyzed websites
            and saved audit results.
          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={refreshHistory}
            disabled={isBusy}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "motion-safe:animate-spin"
                  : ""
              }
            />

            Refresh
          </button>

          <button
            type="button"
            onClick={() => navigate("/audit")}
            className="premium-button flex min-h-11 items-center gap-2 px-4 py-3 text-sm font-semibold"
          >
            <Plus size={18} />
            New Audit
          </button>

        </div>

      </section>

      {/* History Overview */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        <div className="premium-card p-5 sm:p-6">

          <div className="flex items-center gap-4">

            <div className="shrink-0 rounded-xl bg-blue-500/15 p-4">
              <ClipboardList
                size={28}
                className="text-blue-400"
              />
            </div>

            <div className="min-w-0">

              <p className="text-sm text-slate-400">
                Total Saved Audits
              </p>

              <h2 className="mt-1 text-3xl font-bold text-white">
                {totalAudits ??
                  (loading ? "..." : "N/A")}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                All your saved audit records
              </p>

            </div>

          </div>

        </div>

        <div className="premium-card p-5 sm:p-6">

          <div className="flex items-center gap-4">

            <div className="shrink-0 rounded-xl bg-cyan-500/15 p-4">
              <Search
                size={28}
                className="text-cyan-400"
              />
            </div>

            <div className="min-w-0">

              <p className="text-sm text-slate-400">
                Matching Audits
              </p>

              <h2 className="mt-1 text-3xl font-bold text-white">
                {isBusy
                  ? "..."
                  : error
                    ? "N/A"
                    : matchingAudits}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Records matching current filters
              </p>

            </div>

          </div>

        </div>

      </section>

      {/* Search and Filter Section */}

      <section className="premium-card min-w-0 space-y-5 p-4 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-3">

            <div className="rounded-lg bg-blue-500/10 p-3">
              <ListFilter
                size={22}
                className="text-blue-400"
              />
            </div>

            <div>

              <h2 className="text-lg font-bold text-white">
                Search and Filter
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Find specific website audit records
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasFilters || deleting}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={16} />
            Reset Filters
          </button>

        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

          {/* Search Input */}

          <div className="min-w-0 lg:col-span-2">

            <label
              htmlFor="audit-history-search"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Search Websites
            </label>

            <div className="relative">

              <Search
                size={19}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="audit-history-search"
                type="search"
                value={search}
                maxLength={100}
                disabled={deleting}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search website name, domain or URL..."
                className="min-h-12 w-full min-w-0 rounded-xl border border-slate-700 bg-[#0b1427] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
              />

            </div>

          </div>

          {/* Status Filter */}

          <div className="min-w-0">

            <label
              htmlFor="audit-history-status"
              className="mb-2 block text-sm font-medium text-slate-300"
            >
              Audit Status
            </label>

            <select
              id="audit-history-status"
              value={statusFilter}
              disabled={deleting}
              onChange={(event) =>
                handleStatusChange(
                  event.target.value as StatusFilter
                )
              }
              className="min-h-12 w-full rounded-xl border border-slate-700 bg-[#0b1427] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >
              {statusOptions.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>

          </div>

        </div>

        {/* Active Filters */}

        {hasFilters && (

          <div className="flex flex-wrap items-center gap-2">

            <span className="text-xs text-slate-400">
              Active filters:
            </span>

            {search.trim() && (
              <span className="max-w-full break-all rounded-lg bg-blue-500/10 px-3 py-2 text-xs text-blue-300">
                Search: {search.trim()}
              </span>
            )}

            {statusFilter !== "all" && (
              <span className="rounded-lg bg-blue-500/10 px-3 py-2 text-xs capitalize text-blue-300">
                Status: {statusFilter}
              </span>
            )}

          </div>

        )}

      </section>

      {/* Saved Audits Section */}

      <section className="premium-card min-w-0 space-y-5 p-4 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="text-xl font-bold text-white">
              Saved Website Audits
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Your website analysis records
            </p>

          </div>

          {/* Records Per Page */}

          <div className="flex flex-wrap items-center gap-3">

            <label
              htmlFor="records-per-page"
              className="text-xs font-medium text-slate-400"
            >
              Records per page
            </label>

            <select
              id="records-per-page"
              value={limit}
              disabled={isBusy}
              onChange={(event) =>
                handleLimitChange(
                  Number(event.target.value)
                )
              }
              className="min-h-11 rounded-lg border border-slate-700 bg-[#0b1427] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-50"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option
                  key={size}
                  value={size}
                >
                  {size}
                </option>
              ))}
            </select>

          </div>

        </div>

        {/* Results Counter */}

        {!isBusy && !error && (

          <div
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/50 bg-slate-900/30 px-4 py-3"
          >

            <p className="text-sm text-slate-400">

              Showing{" "}

              <span className="font-semibold text-white">
                {firstRecord} - {lastRecord}
              </span>

              {" "}of{" "}

              <span className="font-semibold text-blue-400">
                {matchingAudits}
              </span>

              {" "}audits

            </p>

            {matchingAudits > 0 && (
              <span className="rounded-full bg-blue-500/10 px-3 py-1.5 text-xs text-blue-300">
                Page {page} of {totalPages}
              </span>
            )}

          </div>

        )}

        {/* Loading State */}

        {loading || isDebouncing ? (

          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-4"
          >

            <LoaderCircle
              size={36}
              className="text-blue-400 motion-safe:animate-spin"
            />

            <p className="text-sm text-slate-400">
              {hasFilters
                ? "Searching audit records..."
                : "Loading your audit history..."}
            </p>

          </div>

        ) : error ? (

          /* Error State */

          <div
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-500/5 p-6"
          >

            <div className="flex items-start gap-3">

              <AlertCircle
                size={24}
                className="shrink-0 text-red-400"
              />

              <div className="min-w-0">

                <h3 className="font-semibold text-red-300">
                  Unable to Load Audit History
                </h3>

                <p className="mt-2 break-words text-sm text-slate-300">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={refreshHistory}
                  className="mt-4 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-500"
                >
                  Try Again
                </button>

              </div>

            </div>

          </div>

        ) : audits.length === 0 ? (

          /* Empty State */

          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 p-6 text-center">

            <div className="rounded-full bg-blue-500/10 p-5">

              {hasFilters ? (
                <SearchX
                  size={40}
                  className="text-blue-400"
                />
              ) : (
                <HistoryIcon
                  size={40}
                  className="text-blue-400"
                />
              )}

            </div>

            <h3 className="mt-5 text-lg font-semibold text-white">
              {hasFilters
                ? "No Matching Audits"
                : "No Audits Yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-slate-400">
              {hasFilters
                ? "No audit records match your current search and filters. Try different search terms."
                : "Run your first website audit to start building your audit history."}
            </p>

            <button
              type="button"
              onClick={
                hasFilters
                  ? resetFilters
                  : () => navigate("/audit")
              }
              className="premium-button mt-5 px-5 py-3 text-sm font-semibold"
            >
              {hasFilters
                ? "Clear Filters"
                : "Start First Audit"}
            </button>

          </div>

        ) : (

          /* Audit Records */

          <div className="space-y-4">

            {audits.map((audit) => (

              <article
                key={audit._id}
                className="min-w-0 rounded-xl border border-slate-700/60 bg-slate-800/30 p-4 transition-colors hover:border-blue-400/30 sm:p-5"
              >

                {/* Website Information */}

                <div className="flex flex-wrap items-start justify-between gap-4">

                  <div className="flex min-w-0 flex-1 items-start gap-3">

                    <div className="shrink-0 rounded-xl bg-blue-500/10 p-3">
                      <Globe
                        size={24}
                        className="text-blue-400"
                      />
                    </div>

                    <div className="min-w-0">

                      <h3 className="break-words text-lg font-semibold text-white">
                        {audit.websiteTitle ||
                          audit.domain}
                      </h3>

                      <p className="mt-1 break-all text-sm text-blue-400">
                        {audit.domain}
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">

                        <CalendarDays
                          size={14}
                          className="shrink-0"
                        />

                        {formatDate(audit.createdAt)}

                      </p>

                    </div>

                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium capitalize ${
                      statusStyles[audit.status]
                    }`}
                  >
                    {audit.status}
                  </span>

                </div>

                {/* Audit Statistics */}

                <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">

                  {/* Health Score */}

                  <div className="min-w-0 rounded-lg bg-slate-900/50 p-3">

                    <p className="flex items-center gap-1 text-xs text-slate-400">

                      <ShieldCheck
                        size={14}
                        className="shrink-0"
                      />

                      Health Score

                    </p>

                    <p
                      className={`mt-2 text-xl font-bold ${getScoreColor(
                        audit.overallScore
                      )}`}
                    >
                      {audit.overallScore === null
                        ? "N/A"
                        : `${audit.overallScore}/100`}
                    </p>

                  </div>

                  {/* Detected Issues */}

                  <div className="min-w-0 rounded-lg bg-slate-900/50 p-3">

                    <p className="flex items-center gap-1 text-xs text-slate-400">

                      <AlertCircle
                        size={14}
                        className="shrink-0"
                      />

                      Detected Issues

                    </p>

                    <p className="mt-2 text-xl font-bold text-yellow-400">
                      {audit.overallScore === null
                        ? "N/A"
                        : audit.issueSummary?.total ?? 0}
                    </p>

                  </div>

                  {/* Test Coverage */}

                  <div className="min-w-0 rounded-lg bg-slate-900/50 p-3">

                    <p className="flex items-center gap-1 text-xs text-slate-400">

                      <Activity
                        size={14}
                        className="shrink-0"
                      />

                      Test Coverage

                    </p>

                    <p className="mt-2 text-xl font-bold text-blue-400">
                      {audit.overallScore === null
                        ? "N/A"
                        : `${audit.checkStatistics?.coverage ?? 0}%`}
                    </p>

                  </div>

                  {/* Duration */}

                  <div className="min-w-0 rounded-lg bg-slate-900/50 p-3">

                    <p className="flex items-center gap-1 text-xs text-slate-400">

                      <Clock
                        size={14}
                        className="shrink-0"
                      />

                      Duration

                    </p>

                    <p className="mt-2 text-xl font-bold text-white">
                      {formatDuration(audit.duration)}
                    </p>

                  </div>

                </div>

                {/* Active Audit Progress */}

                {(audit.status === "pending" ||
                  audit.status === "running") && (

                  <div className="mt-4 space-y-2">

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">

                      <span className="text-slate-400">
                        {audit.currentStep}
                      </span>

                      <span className="text-blue-400">
                        {audit.progress}%
                      </span>

                    </div>

                    <div
                      role="progressbar"
                      aria-label="Audit progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={audit.progress}
                      className="h-2 overflow-hidden rounded-full bg-slate-700"
                    >

                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, audit.progress)
                          )}%`,
                        }}
                      />

                    </div>

                  </div>

                )}

                {/* Partial Audit Notice */}

                {audit.status === "partial" && (

                  <p className="mt-4 text-xs leading-relaxed text-yellow-300/80">
                    Partial audit - some checks have
                    not been evaluated.
                  </p>

                )}

                {/* Failed Audit Notice */}

                {audit.status === "failed" && (

                  <p className="mt-4 text-xs leading-relaxed text-red-300">
                    This audit could not be completed.
                    You can start a new website audit.
                  </p>

                )}

                {/* Resume Active Audit */}

                {(audit.status === "pending" ||
                  audit.status === "running") && (

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-slate-700/60 pt-4">

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        navigate(
                          `/audit?auditId=${encodeURIComponent(audit._id)}`
                        )
                      }
                      className="premium-button flex min-h-11 w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >

                      <Activity size={18} />

                      <span>Resume Audit</span>

                      <ChevronRight size={17} />

                    </button>

                  </div>

                )}

                {/* Saved Audit Actions */}

                {finishedStatuses.includes(
                  audit.status
                ) && (

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-slate-700/60 pt-4">

                    {/* View Report Button */}

                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() =>
                        navigate(
                          `/history/${audit._id}`
                        )
                      }
                      className="premium-button flex min-h-11 w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:opacity-50 sm:w-auto"
                    >

                      <ClipboardList size={18} />

                      {audit.status === "completed" ||
                      audit.status === "partial"
                        ? "View Report"
                        : "View Details"}

                      <ChevronRight size={17} />

                    </button>

                    {/* Delete Audit Button */}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        openDeleteModal(audit)
                      }
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-400 transition-colors hover:border-red-500/60 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >

                      <Trash2 size={17} />

                      Delete

                    </button>

                  </div>

                )}

              </article>

            ))}

          </div>

        )}

        {/* Pagination Controls */}

        {!isBusy &&
          !error &&
          pagination &&
          matchingAudits > 0 && (

          <div className="space-y-4 border-t border-slate-700/60 pt-5">

            <div className="flex flex-col items-center justify-between gap-4 xl:flex-row">

              <div className="text-center xl:text-left">

                <p className="text-sm font-medium text-white">
                  Page {page} of {totalPages}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Showing {firstRecord} - {lastRecord} of{" "}
                  {matchingAudits} audits
                </p>

              </div>

              <nav
                aria-label="Audit history pagination"
                className="flex max-w-full flex-wrap items-center justify-center gap-2"
              >

                {/* Previous Button */}

                <button
                  type="button"
                  onClick={() =>
                    handlePageChange(page - 1)
                  }
                  disabled={
                    isBusy ||
                    !pagination.hasPreviousPage
                  }
                  className={paginationButtonClass}
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                {/* First Page */}

                {visiblePages.length > 0 &&
                  visiblePages[0] > 1 && (

                  <>

                    <button
                      type="button"
                      aria-label="Go to page 1"
                      onClick={() =>
                        handlePageChange(1)
                      }
                      className={`${paginationButtonClass} min-w-11`}
                    >
                      1
                    </button>

                    {visiblePages[0] > 2 && (
                      <span className="px-1 text-slate-500">
                        ...
                      </span>
                    )}

                  </>

                )}

                {/* Page Number Buttons */}

                {visiblePages.map((pageNumber) => (

                  <button
                    key={pageNumber}
                    type="button"
                    aria-label={`Go to page ${pageNumber}`}
                    aria-current={
                      page === pageNumber
                        ? "page"
                        : undefined
                    }
                    onClick={() =>
                      handlePageChange(pageNumber)
                    }
                    className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                      page === pageNumber
                        ? "border-blue-500 bg-blue-600 text-white"
                        : "border-slate-700 bg-slate-800/40 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {pageNumber}
                  </button>

                ))}

                {/* Last Page */}

                {visiblePages.length > 0 &&
                  visiblePages[
                    visiblePages.length - 1
                  ] < totalPages && (

                  <>

                    {visiblePages[
                      visiblePages.length - 1
                    ] < totalPages - 1 && (

                      <span className="px-1 text-slate-500">
                        ...
                      </span>

                    )}

                    <button
                      type="button"
                      aria-label={`Go to page ${totalPages}`}
                      onClick={() =>
                        handlePageChange(totalPages)
                      }
                      className={`${paginationButtonClass} min-w-11`}
                    >
                      {totalPages}
                    </button>

                  </>

                )}

                {/* Next Button */}

                <button
                  type="button"
                  onClick={() =>
                    handlePageChange(page + 1)
                  }
                  disabled={
                    isBusy ||
                    !pagination.hasNextPage
                  }
                  className={paginationButtonClass}
                >
                  Next
                  <ChevronRight size={17} />
                </button>

              </nav>

            </div>

          </div>

        )}

      </section>

      {/* ================================== */}
      {/* Delete Audit Confirmation Modal    */}
      {/* ================================== */}

      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-audit-title"
        aria-describedby="delete-audit-description"
        onCancel={(event) => {
          event.preventDefault();
          closeDeleteModal();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-[#0b1427] p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >

        {selectedAudit && (

          <div className="relative space-y-5 p-5 sm:p-7">

            {/* Close Button */}

            <button
              type="button"
              aria-label="Close delete confirmation"
              onClick={closeDeleteModal}
              disabled={deleting}
              className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-40"
            >
              <X size={21} />
            </button>

            {/* Delete Icon */}

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10">

              <Trash2
                size={30}
                className="text-red-400"
              />

            </div>

            {/* Confirmation Message */}

            <div className="text-center">

              <h2
                id="delete-audit-title"
                className="text-2xl font-bold text-white"
              >
                Delete Audit?
              </h2>

              <p
                id="delete-audit-description"
                className="mt-3 text-sm leading-relaxed text-slate-400"
              >
                Are you sure you want to permanently
                delete this saved website audit?
              </p>

            </div>

            {/* Selected Audit Information */}

            <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-4">

              <div className="flex items-start gap-3">

                <div className="shrink-0 rounded-lg bg-blue-500/10 p-3">

                  <Globe
                    size={22}
                    className="text-blue-400"
                  />

                </div>

                <div className="min-w-0">

                  <h3 className="break-words font-semibold text-white">
                    {selectedAudit.websiteTitle ||
                      selectedAudit.domain}
                  </h3>

                  <p className="mt-1 break-all text-sm text-blue-400">
                    {selectedAudit.domain}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {formatDate(
                      selectedAudit.createdAt
                    )}
                  </p>

                </div>

              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">

                <div className="rounded-lg bg-slate-800/50 p-3">

                  <p className="text-xs text-slate-400">
                    Health Score
                  </p>

                  <p
                    className={`mt-1 text-lg font-bold ${getScoreColor(
                      selectedAudit.overallScore
                    )}`}
                  >
                    {selectedAudit.overallScore === null
                      ? "N/A"
                      : `${selectedAudit.overallScore}/100`}
                  </p>

                </div>

                <div className="rounded-lg bg-slate-800/50 p-3">

                  <p className="text-xs text-slate-400">
                    Audit Status
                  </p>

                  <p className="mt-1 text-sm font-semibold capitalize text-white">
                    {selectedAudit.status}
                  </p>

                </div>

              </div>

            </div>

            {/* Permanent Deletion Warning */}

            <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4">

              <AlertTriangle
                size={20}
                className="shrink-0 text-red-400"
              />

              <p className="text-xs leading-relaxed text-red-300">
                This action cannot be undone.
                The saved audit report and its
                analysis results will be permanently
                removed.
              </p>

            </div>

            {/* Delete Error */}

            {deleteError && (

              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3"
              >

                <AlertCircle
                  size={18}
                  className="shrink-0 text-red-400"
                />

                <p className="break-words text-sm text-red-300">
                  {deleteError}
                </p>

              </div>

            )}

            {/* Modal Actions */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

              <button
                ref={cancelButtonRef}
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="flex min-h-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteAudit}
                disabled={deleting}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >

                {deleting ? (

                  <>

                    <LoaderCircle
                      size={18}
                      className="motion-safe:animate-spin"
                    />

                    Deleting...

                  </>

                ) : (

                  <>

                    <Trash2 size={18} />
                    

                    Delete Audit

                  </>

                )}

              </button>

            </div>

          </div>

        )}

      </dialog>

    </div>
  );
}

export default History;
