import { useEffect, useState } from "react";

import {
  Globe,
  Activity,
  ShieldCheck,
  TrendingUp,
  Search,
  RefreshCw,
  ArrowUpRight,
  Eye,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Layers,
  ScanSearch,
  X,
} from "lucide-react";

import { motion } from "framer-motion";

import { useNavigate } from "react-router-dom";

import websiteApi, {
  getWebsiteErrorMessage,
  isWebsiteRequestCancelled,
} from "../api/websiteApi";

import type {
  Website,
  WebsiteStatistics,
  WebsitePagination,
  WebsiteHealthFilter,
  WebsiteHealthStatus,
} from "../types/website";

// ==========================================
// Configuration
// ==========================================

const PAGE_SIZE = 6;

const initialStatistics: WebsiteStatistics = {
  totalWebsites: 0,
  totalAudits: 0,
  healthyWebsites: 0,
  needsImprovement: 0,
  poorWebsites: 0,
  averageScore: null,
};

const healthStyles: Record<
  WebsiteHealthStatus,
  {
    label: string;
    text: string;
    background: string;
    progress: string;
  }
> = {
  healthy: {
    label: "Healthy",
    text: "text-emerald-400",
    background: "bg-emerald-500/10",
    progress: "bg-emerald-500",
  },

  needs_improvement: {
    label: "Needs Improvement",
    text: "text-amber-400",
    background: "bg-amber-500/10",
    progress: "bg-amber-500",
  },

  poor: {
    label: "Poor",
    text: "text-red-400",
    background: "bg-red-500/10",
    progress: "bg-red-500",
  },
};

// ==========================================
// Helpers
// ==========================================

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ==========================================
// Main Component
// ==========================================

export default function Websites() {
  const navigate = useNavigate();

  const [websites, setWebsites] =
    useState<Website[]>([]);

  const [statistics, setStatistics] =
    useState<WebsiteStatistics>(
      initialStatistics
    );

  const [pagination, setPagination] =
    useState<WebsitePagination | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [health, setHealth] =
    useState<WebsiteHealthFilter>("all");

  const [page, setPage] =
    useState(1);

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // Search Debouncing
  // ========================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  // ========================================
  // Fetch Websites
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadWebsites = async () => {
      setLoading(true);
      setError("");

      try {
        const response =
          await websiteApi.getWebsites(
            {
              page,
              limit: PAGE_SIZE,
              search: debouncedSearch,
              health,
            },
            controller.signal
          );

        if (controller.signal.aborted) {
          return;
        }

        if (!response.success) {
          throw new Error(
            "Website request failed."
          );
        }

        setStatistics(response.statistics);

        if (
          page > 1 &&
          page > response.pagination.totalPages
        ) {
          setPage(
            Math.max(
              1,
              response.pagination.totalPages
            )
          );

          return;
        }

        setWebsites(response.websites);
        setPagination(response.pagination);
      } catch (err) {
        if (
          controller.signal.aborted ||
          isWebsiteRequestCancelled(err)
        ) {
          return;
        }

        setError(getWebsiteErrorMessage(err));
        setWebsites([]);
        setPagination(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadWebsites();

    return () => controller.abort();
  }, [
    page,
    debouncedSearch,
    health,
    refreshKey,
  ]);

  // ========================================
  // Actions
  // ========================================

  const refreshWebsites = () => {
    setRefreshKey((previous) => previous + 1);
  };

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setHealth("all");
    setPage(1);
  };

  const handleReAudit = (website: Website) => {
    navigate(
      `/audit?url=${encodeURIComponent(
        website.url
      )}`
    );
  };

  // ========================================
  // Statistics Cards
  // ========================================

  const stats = [
    {
      title: "Total Websites",
      value: statistics.totalWebsites,
      icon: Globe,
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Evaluated Audits",
      value: statistics.totalAudits,
      icon: Activity,
      color: "text-violet-400",
      background: "bg-violet-500/10",
    },
    {
      title: "Healthy Websites",
      value: statistics.healthyWebsites,
      icon: ShieldCheck,
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
    },
    {
      title: "Average Latest Score",
      value:
        statistics.averageScore === null
          ? "N/A"
          : `${statistics.averageScore}/100`,
      icon: TrendingUp,
      color: "text-cyan-400",
      background: "bg-cyan-500/10",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* Page Header */}

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            My Websites
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Monitor, manage and improve your audited websites.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={refreshWebsites}
            disabled={loading}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>

          <button
            type="button"
            onClick={() => navigate("/audit")}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={18} />

            New Audit
          </button>

        </div>
      </div>

      {/* Hero Section */}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-hero relative overflow-hidden rounded-2xl border border-blue-500/20 p-5 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

          <div className="max-w-xl">

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">

              <Activity size={14} />

              Website Intelligence

            </div>

            <h2 className="text-2xl font-bold text-white sm:text-3xl">
              Your Digital
              <span className="gradient-text">
                {" "}Website Portfolio
              </span>
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Track website performance, review audit
              results and identify optimization
              opportunities from one central dashboard.
            </p>

            <div className="mt-5 flex flex-wrap gap-3 text-xs">

              <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-400">
                {statistics.healthyWebsites} Healthy
              </span>

              <span className="rounded-lg bg-amber-500/10 px-3 py-2 text-amber-400">
                {statistics.needsImprovement} Need Improvement
              </span>

              <span className="rounded-lg bg-red-500/10 px-3 py-2 text-red-400">
                {statistics.poorWebsites} Poor
              </span>

            </div>

          </div>

          <div className="hidden shrink-0 md:block">

            <div className="relative flex h-40 w-40 items-center justify-center rounded-full border border-blue-400/20 bg-blue-500/5 shadow-2xl shadow-blue-500/10">

              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{
                  duration: 25,
                  repeat: Infinity,
                  ease: "linear",
                }}
                className="absolute inset-3 rounded-full border border-dashed border-blue-400/30 motion-reduce:hidden"
              />

              <Globe
                size={76}
                strokeWidth={1}
                className="text-blue-400"
              />

              <div className="absolute bottom-1 right-1 rounded-xl border border-emerald-500/20 bg-slate-900 p-3">

                <ShieldCheck
                  size={24}
                  className="text-emerald-400"
                />

              </div>
            </div>
          </div>

        </div>
      </motion.section>

      {/* Statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="premium-card min-w-0 rounded-2xl p-5"
            >
              <div className="flex items-center justify-between gap-3">

                <div className="min-w-0">

                  <p className="text-xs text-slate-400">
                    {stat.title}
                  </p>

                  <h3 className="mt-2 text-2xl font-bold text-white">
                    {loading || error ? "—" : stat.value}
                  </h3>

                </div>

                <div className={`shrink-0 rounded-xl p-3 ${stat.background}`}>

                  <Icon
                    size={23}
                    className={stat.color}
                  />

                </div>
              </div>
            </motion.div>
          );
        })}

      </div>

      {/* Search and Filters */}

      <section className="premium-card rounded-2xl p-4 sm:p-5">

        <div className="flex flex-col gap-3 lg:flex-row">

          <div className="relative flex-1">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="search"
              aria-label="Search websites"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search domain or website..."
              className="min-h-11 w-full rounded-xl border border-slate-700 bg-[#0b1427] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
            />

          </div>

          <select
            aria-label="Filter website health"
            value={health}
            onChange={(event) => {
              setHealth(
                event.target.value as WebsiteHealthFilter
              );
              setPage(1);
            }}
            className="min-h-11 rounded-xl border border-slate-700 bg-[#0b1427] px-4 py-3 text-sm text-slate-200 outline-none focus:border-blue-500"
          >
            <option value="all">
              All Health Status
            </option>

            <option value="healthy">
              Healthy
            </option>

            <option value="needs_improvement">
              Needs Improvement
            </option>

            <option value="poor">
              Poor
            </option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            <X size={16} />

            Reset
          </button>

        </div>

        {!loading && !error && pagination && (
          <p className="mt-4 text-xs text-slate-400">
            Showing {websites.length} of{" "}
            {pagination.total} matching websites
          </p>
        )}

      </section>

      {/* Loading State */}

      {loading && (
        <section className="premium-card flex min-h-64 flex-col items-center justify-center rounded-2xl p-8">

          <LoaderCircle
            size={38}
            className="animate-spin text-blue-400"
          />

          <h3 className="mt-4 font-semibold text-white">
            Loading Websites
          </h3>

          <p className="mt-2 text-center text-sm text-slate-400">
            Retrieving your website portfolio...
          </p>

        </section>
      )}

      {/* Error State */}

      {!loading && error && (
        <section
          role="alert"
          className="premium-card flex flex-col items-center rounded-2xl p-8 text-center"
        >

          <AlertCircle
            size={40}
            className="text-red-400"
          />

          <h3 className="mt-4 text-lg font-semibold text-white">
            Unable to Load Websites
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            {error}
          </p>

          <button
            type="button"
            onClick={refreshWebsites}
            className="mt-5 min-h-11 rounded-xl bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-500"
          >
            Try Again
          </button>

        </section>
      )}

      {/* Empty State */}

      {!loading && !error && websites.length === 0 && (
        <section className="premium-card flex flex-col items-center rounded-2xl p-8 text-center">

          <ScanSearch
            size={48}
            className="text-blue-400"
          />

          <h3 className="mt-4 text-xl font-semibold text-white">
            No Websites Found
          </h3>

          <p className="mt-2 max-w-md text-sm text-slate-400">
            {debouncedSearch || health !== "all"
              ? "No websites match your current filters."
              : "Complete your first website audit to start building your portfolio."}
          </p>

          <button
            type="button"
            onClick={() => {
              if (debouncedSearch || health !== "all") {
                resetFilters();
              } else {
                navigate("/audit");
              }
            }}
            className="mt-5 min-h-11 rounded-xl bg-blue-600 px-5 py-2 text-sm text-white hover:bg-blue-500"
          >
            {debouncedSearch || health !== "all"
              ? "Clear Filters"
              : "Start New Audit"}
          </button>

        </section>
      )}

      {/* Website Cards */}

      {!loading && !error && websites.length > 0 && (

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">

          {websites.map((website, index) => {
            const style =
              healthStyles[website.healthStatus];

            return (
              <motion.article
                key={website._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: index * 0.07,
                }}
                className="premium-card group min-w-0 overflow-hidden rounded-2xl border border-slate-700/50 p-5 transition-colors hover:border-blue-500/40"
              >

                {/* Website Identity */}

                <div className="flex items-start gap-3">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">

                    <Globe
                      size={24}
                      className="text-blue-400"
                    />

                  </div>

                  <div className="min-w-0 flex-1">

                    <h3
                      title={website.domain}
                      className="break-all text-base font-semibold text-white"
                    >
                      {website.domain}
                    </h3>

                    <p
                      title={website.websiteTitle}
                      className="mt-1 truncate text-xs text-slate-400"
                    >
                      {website.websiteTitle ||
                        "Audited Website"}
                    </p>

                  </div>

                </div>

                {/* Status */}

                <div className="mt-4 flex flex-wrap gap-2">

                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${style.background} ${style.text}`}>
                    {style.label}
                  </span>

                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs capitalize text-slate-300">
                    {website.latestStatus} audit
                  </span>

                </div>

                {/* Score */}

                <div className="mt-5 rounded-xl border border-slate-700/50 bg-[#07101f] p-4">

                  <div className="flex items-center justify-between gap-2">

                    <span className="text-xs text-slate-400">
                      Latest Evaluated Score
                    </span>

                    <span className={`text-2xl font-bold ${style.text}`}>
                      {website.latestScore}

                      <span className="text-xs text-slate-500">
                        /100
                      </span>
                    </span>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Website audit score"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={website.latestScore}
                    className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800"
                  >

                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${website.latestScore}%`,
                      }}
                      transition={{ duration: 0.7 }}
                      className={`h-full rounded-full ${style.progress}`}
                    />

                  </div>

                  <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-400">

                    <span>
                      Average: {website.averageScore}/100
                    </span>

                    <span>
                      Coverage:{" "}
                      {website.coverage == null
                        ? "N/A"
                        : `${website.coverage}%`}
                    </span>

                  </div>

                </div>

                {/* Website Metrics */}

                <div className="mt-4 grid grid-cols-2 gap-3">

                  <div className="min-w-0 rounded-xl bg-slate-800/40 p-3">

                    <Layers
                      size={16}
                      className="text-blue-400"
                    />

                    <p className="mt-2 text-lg font-bold text-white">
                      {website.totalAudits}
                    </p>

                    <p className="text-xs text-slate-400">
                      Evaluated Audits
                    </p>

                  </div>

                  <div className="min-w-0 rounded-xl bg-slate-800/40 p-3">

                    <AlertCircle
                      size={16}
                      className="text-amber-400"
                    />

                    <p className="mt-2 text-lg font-bold text-white">
                      {website.issueSummary?.total ?? "N/A"}
                    </p>

                    <p className="text-xs text-slate-400">
                      Latest Issues
                    </p>

                  </div>

                </div>

                {/* Audit Date */}

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">

                  <CalendarDays
                    size={15}
                    className="shrink-0"
                  />

                  Latest evaluated audit:{" "}
                  {formatDate(website.latestAuditDate)}

                </div>

                {/* Actions */}

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/history/${website.latestAuditId}`
                      )
                    }
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-3 text-xs font-medium text-slate-200 transition hover:border-blue-500 hover:text-blue-400"
                  >

                    <Eye size={16} />

                    View Report

                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleReAudit(website)
                    }
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-xs font-semibold text-white transition hover:bg-blue-500"
                  >

                    <RefreshCw size={15} />

                    Re-Audit

                  </button>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/history?search=${encodeURIComponent(
                        website.domain
                      )}`
                    )
                  }
                  className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 text-xs text-blue-400 transition hover:text-blue-300"
                >

                  View Audit History

                  <ArrowUpRight size={14} />

                </button>

              </motion.article>
            );
          })}

        </div>
      )}

      {/* Pagination */}

      {!loading &&
        !error &&
        pagination &&
        pagination.total > 0 && (

          <section className="premium-card flex flex-col items-center justify-between gap-4 rounded-2xl p-4 sm:flex-row">

            <p className="text-sm text-slate-400">
              Page {pagination.page} of{" "}
              {pagination.totalPages}
            </p>

            <div className="flex gap-2">

              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(1, previous - 1)
                  )
                }
                className="flex min-h-11 items-center gap-1 rounded-xl border border-slate-700 px-3 text-sm text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >

                <ChevronLeft size={17} />

                Previous

              </button>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="flex min-h-11 items-center gap-1 rounded-xl border border-slate-700 px-3 text-sm text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >

                Next

                <ChevronRight size={17} />

              </button>

            </div>

          </section>
        )}

      {/* Methodology Notice */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-500/10 bg-blue-500/5 p-4">

        <ShieldCheck
          size={19}
          className="mt-0.5 shrink-0 text-blue-400"
        />

        <p className="text-xs leading-relaxed text-slate-400">
          Websites are grouped by domain using completed
          and partial audits. Health classifications
          are based on the latest evaluated score and
          do not guarantee website security or complete
          compliance.
        </p>

      </div>

    </div>
  );
}