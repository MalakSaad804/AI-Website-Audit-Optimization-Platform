import {
  lazy,
  Suspense,
  useState,
  useEffect,
} from "react";

import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  ScanSearch,
  Globe,
  Activity,
  TriangleAlert,
  ArrowRight,
  ClipboardList,
  Search,
  Gauge,
  Accessibility,
  ShieldCheck,
  Smartphone,
  FileText,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  ShieldAlert,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import AnimatedCard from "../components/AnimatedCard";
import ScoreRing from "../components/ScoreRing";

import auditApi from "../api/auditApi";

import type {
  Audit,
  AuditCategory,
  AuditStats,
  AuditHistoryItem,
  AuditStatus,
} from "../types/audit";

const AuditScene = lazy(
  () => import("../components/AuditScene")
);

// ==========================================
// Analysis categories
// ==========================================

const categories = [
  {
    key: "seo",
    title: "SEO Analysis",
    icon: Search,
    description: "Improve search engine visibility.",
  },
  {
    key: "performance",
    title: "Performance",
    icon: Gauge,
    description: "Measure speed and loading metrics.",
  },
  {
    key: "accessibility",
    title: "Accessibility",
    icon: Accessibility,
    description: "Create an inclusive experience.",
  },
  {
    key: "security",
    title: "Security",
    icon: ShieldCheck,
    description: "Identify basic security issues.",
  },
  {
    key: "mobile",
    title: "Mobile Usability",
    icon: Smartphone,
    description: "Optimize for every screen.",
  },
  {
    key: "content",
    title: "Content Quality",
    icon: FileText,
    description: "Improve website content.",
  },
] satisfies {
  key: AuditCategory;
  title: string;
  icon: typeof Search;
  description: string;
}[];

// ==========================================
// Audit status styles
// ==========================================

const statusStyles: Record<AuditStatus, string> = {
  completed: "bg-green-500/15 text-green-400",
  partial: "bg-yellow-500/15 text-yellow-400",
  pending: "bg-slate-500/15 text-slate-300",
  running: "bg-blue-500/15 text-blue-400",
  failed: "bg-red-500/15 text-red-400",
  cancelled: "bg-slate-500/15 text-slate-400",
};

// ==========================================
// Score color
// ==========================================

function getScoreColor(score: number | null) {
  if (score === null) return "text-slate-400";
  if (score >= 90) return "text-green-400";
  if (score >= 70) return "text-blue-400";
  if (score >= 50) return "text-yellow-400";

  return "text-red-400";
}

function getBarColor(score: number | null) {
  if (score === null) return "bg-slate-600";
  if (score >= 90) return "bg-green-500";
  if (score >= 70) return "bg-blue-500";
  if (score >= 50) return "bg-yellow-500";

  return "bg-red-500";
}

// ==========================================
// Dashboard
// ==========================================

function Dashboard() {
  const navigate = useNavigate();

  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  const [stats, setStats] =
    useState<AuditStats | null>(null);

  const [recentAudits, setRecentAudits] =
    useState<AuditHistoryItem[]>([]);

  const [latestAudit, setLatestAudit] =
    useState<Audit | null>(null);

  const [dashboardLoading, setDashboardLoading] =
    useState(true);

  const [dashboardError, setDashboardError] =
    useState("");

  const [reportError, setReportError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // Fetch real dashboard data
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      setDashboardLoading(true);
      setDashboardError("");
      setReportError("");

      setStats(null);
      setRecentAudits([]);
      setLatestAudit(null);

      try {
        const response =
          await auditApi.getAuditStats(
            controller.signal
          );

        if (controller.signal.aborted) return;

        setStats(response.stats);

        setRecentAudits(response.recentAudits);

        // Find the latest evaluated audit
        let latest = response.recentAudits.find(
          (item) =>
            item.status === "completed" ||
            item.status === "partial"
        );

        try {
          // If recent audits contain only failed
          // or active audits, search older reports.
          if (!latest) {
            const [completed, partial] =
              await Promise.all([
                auditApi.getAudits(
                  {
                    page: 1,
                    limit: 1,
                    status: "completed",
                  },
                  controller.signal
                ),

                auditApi.getAudits(
                  {
                    page: 1,
                    limit: 1,
                    status: "partial",
                  },
                  controller.signal
                ),
              ]);

            latest = [
              ...completed.audits,
              ...partial.audits,
            ].sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )[0];
          }

          if (latest) {
            const report =
              await auditApi.getAuditById(
                latest._id,
                controller.signal
              );

            if (!controller.signal.aborted) {
              setLatestAudit(report.audit);
            }
          }
        } catch (err) {
          if (!controller.signal.aborted) {
            setReportError(
              auditApi.getAuditErrorMessage(err)
            );
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setDashboardError(
            auditApi.getAuditErrorMessage(err)
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setDashboardLoading(false);
        }
      }
    };

    void fetchDashboard();

    return () => controller.abort();
  }, [refreshKey]);

  // ========================================
  // Dynamic statistics
  // ========================================

  const statistics = [
    {
      title: "Total Audits",
      value: stats?.totalAudits ?? null,
      icon: ScanSearch,
      description: "All website audit records",
    },
    {
      title: "Total Websites",
      value: stats?.totalWebsites ?? null,
      icon: Globe,
      description: "Unique evaluated websites",
    },
    {
      title: "Average Score",
      value: stats?.averageScore ?? null,
      icon: Activity,
      description: "Average evaluated audit score",
    },
    {
      title: "Issues Found",
      value: stats?.totalIssues ?? null,
      icon: TriangleAlert,
      description: "Detected website issues",
    },
    {
      title: "Critical Issues",
      value: stats?.criticalIssues ?? null,
      icon: ShieldAlert,
      description: "Critical findings across audits",
    },
    {
      title: "Recommendations",
      value: stats?.totalRecommendations ?? null,
      icon: Lightbulb,
      description: "Optimization opportunities",
    },
    {
      title: "Evaluated Audits",
      value: stats
        ? stats.completedAudits +
          stats.partialAudits
        : null,
      icon: CheckCircle2,
      description: "Completed and partial audits",
    },
    {
      title: "Active Audits",
      value: stats?.activeAudits ?? null,
      icon: Activity,
      description: "Pending and running audits",
    },
  ];

  // ========================================
  // Start audit navigation
  // ========================================

  const handleAudit = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    try {
      const value = url.trim();

      if (
        !value ||
        value.length > 2048 ||
        /[\s\\]/.test(value)
      ) {
        throw new Error("Invalid URL");
      }

      const normalizedUrl =
        /^[a-z][a-z\d+.-]*:/i.test(value)
          ? value
          : `https://${value}`;

      const parsedUrl = new URL(normalizedUrl);

      if (
        !["http:", "https:"].includes(
          parsedUrl.protocol
        ) ||
        !parsedUrl.hostname.includes(".") ||
        parsedUrl.username ||
        parsedUrl.password ||
        parsedUrl.port
      ) {
        throw new Error("Invalid URL");
      }

      parsedUrl.hash = "";

      navigate(
        `/audit?url=${encodeURIComponent(
          parsedUrl.href
        )}`
      );
    } catch {
      setError(
        "Please enter a valid HTTP or HTTPS website URL."
      );
    }
  };

  // ========================================
  // Refresh dashboard
  // ========================================

  const handleRefresh = () => {
    setRefreshKey((previous) => previous + 1);
  };

  return (
    <div className="space-y-7">

      {/* Dashboard Heading */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
            <Sparkles size={17} />
            AI Website Intelligence
          </div>

          <h1 className="mt-2 text-3xl font-bold text-white">
            Website Audit Overview
          </h1>

          <p className="mt-2 text-sm text-slate-300">
            Discover insights and improve your digital presence.
          </p>

        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={dashboardLoading}
          className="flex items-center gap-2 rounded-lg border border-blue-400/25 bg-blue-500/10 px-4 py-3 text-sm font-medium text-blue-300 hover:bg-blue-500/20 disabled:opacity-50"
        >

          <RefreshCw
            size={17}
            className={
              dashboardLoading
                ? "animate-spin"
                : ""
            }
          />

          Refresh Dashboard

        </button>

      </div>

      {/* Premium 3D Hero */}

      <section className="premium-hero">

        <div className="hero-grid grid items-center xl:grid-cols-[1.4fr_1fr]">

          <div className="relative z-10 p-6 sm:p-10">

            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">

              <Sparkles size={15} />

              INTELLIGENT WEBSITE AUDITING

            </div>

            <h2 className="gradient-text mt-6 text-3xl font-extrabold leading-tight sm:text-5xl">
              Unlock your website's full potential.
            </h2>

            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              Analyze SEO, performance, accessibility,
              security and content with intelligent
              website insights.
            </p>

            <form
              onSubmit={handleAudit}
              className="mt-7 space-y-3"
            >

              <div className="flex flex-col gap-3 2xl:flex-row">

                <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-blue-400/25 bg-[#080f22] px-4">

                  <Globe
                    size={21}
                    className="shrink-0 text-blue-400"
                  />

                  <input
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    maxLength={2048}
                    value={url}
                    onChange={(event) => {
                      setUrl(event.target.value);
                      setError("");
                    }}
                    placeholder="https://yourwebsite.com"
                    aria-label="Website URL"
                    required
                    className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-400"
                  />

                </div>

                <button
                  type="submit"
                  className="premium-button flex items-center justify-center gap-2 px-6 py-4 text-sm font-semibold"
                >
                  Run Audit
                  <ArrowRight size={18} />
                </button>

              </div>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-red-300"
                >
                  {error}
                </p>
              )}

            </form>

            <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-300">

              <span className="flex items-center gap-2">

                <ShieldCheck
                  size={16}
                  className="text-blue-400"
                />

                Public website analysis

              </span>

              <span className="flex items-center gap-2">

                <Activity
                  size={16}
                  className="text-blue-400"
                />

                Detailed insights

              </span>

            </div>

          </div>

          {/* Existing 3D Animation */}

          <Suspense
            fallback={
              <div className="flex h-[340px] items-center justify-center text-blue-300">
                Loading 3D visualization...
              </div>
            }
          >
            <AuditScene />
          </Suspense>

        </div>

      </section>

      {/* Dashboard Error */}

      {dashboardError && (
        <section
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-5"
        >

          <TriangleAlert
            size={22}
            className="shrink-0 text-red-400"
          />

          <div>

            <h3 className="font-semibold text-red-400">
              Unable to load dashboard
            </h3>

            <p className="mt-1 text-sm text-red-200">
              {dashboardError}
            </p>

            <button
              type="button"
              onClick={handleRefresh}
              className="mt-3 rounded-lg bg-red-500/15 px-4 py-2 text-sm text-red-200"
            >
              Try Again
            </button>

          </div>

        </section>
      )}

      {/* Dynamic Statistics */}

      <section aria-busy={dashboardLoading}>

        <div className="mb-5 flex items-center justify-between gap-3">

          <h2 className="text-xl font-bold text-white">
            Audit Statistics
          </h2>

          {dashboardLoading && (
            <span
              role="status"
              className="flex items-center gap-2 text-sm text-blue-400"
            >
              <LoaderCircle
                size={16}
                className="animate-spin"
              />
              Loading...
            </span>
          )}

        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

          {statistics.map((stat, index) => {
            const Icon = stat.icon;

            return (
              <AnimatedCard
                key={stat.title}
                delay={index * 0.05}
                className="p-5"
              >

                <div className="flex items-center justify-between">

                  <p className="text-sm font-medium text-slate-300">
                    {stat.title}
                  </p>

                  <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-blue-400">
                    <Icon size={22} />
                  </div>

                </div>

                <h3 className="mt-5 text-4xl font-bold text-white">

                  {dashboardLoading
                    ? "..."
                    : stat.value === null
                      ? "N/A"
                      : stat.title === "Average Score"
                        ? `${stat.value}/100`
                        : stat.value.toLocaleString()}

                </h3>

                <p className="mt-3 text-xs text-slate-400">
                  {stat.description}
                </p>

                <div className="mt-5 h-px bg-gradient-to-r from-blue-500/50 to-transparent" />

              </AnimatedCard>
            );
          })}

        </div>

      </section>

      {/* Website Health Score */}

      <section className="premium-card p-6">

        <div className="mb-6 flex items-center justify-between gap-4">

          <div>

            <h2 className="text-xl font-bold text-white">
              Website Health Intelligence
            </h2>

            <p className="mt-2 text-sm text-slate-400">

              {latestAudit
                ? `Latest evaluated audit: ${latestAudit.domain}`
                : "Category-wise website analysis"}

            </p>

          </div>

          <Activity
            className="shrink-0 text-blue-400"
            size={26}
          />

        </div>

        {reportError && (
          <p
            role="alert"
            className="mb-5 text-sm text-red-300"
          >
            {reportError}
          </p>
        )}

        {latestAudit?.status === "partial" && (
          <div className="mb-6 rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-4 text-sm text-yellow-200">

            Partial audit:{" "}
            {latestAudit.checkStatistics.coverage}%
            {" "}test coverage. Some checks were not evaluated.

          </div>
        )}

        <div className="grid items-center gap-8 md:grid-cols-[220px_1fr]">

          <ScoreRing
            score={latestAudit?.overallScore ?? null}
            label="Latest Audit Score"
            size={180}
          />

          <div className="space-y-5">

            {categories.map((category) => {
              const score =
                latestAudit?.[category.key]?.score ??
                null;

              const categoryStatus =
                latestAudit?.[category.key]?.status;

              return (
                <div key={category.key}>

                  <div className="mb-2 flex justify-between gap-3">

                    <span className="text-sm font-medium text-slate-300">
                      {category.title}
                    </span>

                    <span
                      className={`text-xs font-semibold ${getScoreColor(
                        score
                      )}`}
                    >

                      {dashboardLoading
                        ? "Loading..."
                        : score === null
                          ? "Not evaluated"
                          : `${score}/100`}

                      {categoryStatus === "partial"
                        ? " (Partial)"
                        : ""}

                    </span>

                  </div>

                  <div
                    className="h-2 overflow-hidden rounded-full bg-slate-800"
                    role="progressbar"
                    aria-label={category.title}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={
                      score === null
                        ? undefined
                        : score
                    }
                    aria-valuetext={
                      score === null
                        ? "Not evaluated"
                        : `${score} out of 100`
                    }
                  >

                    <div
                      className={`h-full rounded-full transition-all duration-700 ${getBarColor(
                        score
                      )}`}
                      style={{
                        width: `${score ?? 0}%`,
                      }}
                    />

                  </div>

                </div>
              );
            })}

          </div>

        </div>

      </section>

      {/* Analysis Categories */}

      <section>

        <h2 className="mb-5 text-xl font-bold text-white">
          Intelligent Analysis
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

          {categories.map((category, index) => {
            const Icon = category.icon;

            return (
              <AnimatedCard
                key={category.key}
                delay={index * 0.05}
                className="p-6"
              >

                <div className="inline-flex rounded-xl border border-blue-400/20 bg-blue-500/10 p-4 text-blue-400">

                  <Icon size={25} />

                </div>

                <h3 className="mt-5 text-lg font-semibold text-white">
                  {category.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {category.description}
                </p>

              </AnimatedCard>
            );
          })}

        </div>

      </section>

      {/* Recent Audits */}

      <section className="premium-card p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

          <div>

            <h2 className="text-xl font-bold text-white">
              Recent Audits
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Your latest website audit activity.
            </p>

          </div>

          <button
            type="button"
            onClick={() => navigate("/audit")}
            className="premium-button flex items-center gap-2 px-4 py-3 text-sm font-semibold"
          >

            <ScanSearch size={17} />

            New Audit

          </button>

        </div>

        {dashboardLoading ? (

          <div
            role="status"
            className="flex items-center justify-center gap-3 py-12 text-blue-400"
          >

            <LoaderCircle
              size={24}
              className="animate-spin"
            />

            Loading recent audits...

          </div>

        ) : dashboardError ? (

          <p className="py-8 text-center text-sm text-slate-400">
            Recent audits could not be loaded.
          </p>

        ) : recentAudits.length === 0 ? (

          <div className="flex flex-col items-center py-12 text-center">

            <div className="rounded-2xl border border-blue-400/20 bg-blue-500/10 p-5">

              <ClipboardList
                size={40}
                className="text-blue-400"
              />

            </div>

            <h3 className="mt-5 font-semibold text-white">
              No audits yet
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Start your first website audit to unlock insights.
            </p>

            <button
              type="button"
              onClick={() => navigate("/audit")}
              className="premium-button mt-6 px-6 py-3 text-sm font-semibold"
            >
              Create New Audit
            </button>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[800px] text-left text-sm">

              <thead>

                <tr className="border-b border-slate-700/60 text-slate-400">

                  <th className="px-4 py-4 font-medium">
                    Website
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Score
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Status
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Issues
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Coverage
                  </th>

                  <th className="px-4 py-4 font-medium">
                    Date
                  </th>

                </tr>

              </thead>

              <tbody>

                {recentAudits.map((item) => (
                  <tr
                    key={item._id}
                    className="border-b border-slate-700/30 transition-colors hover:bg-slate-800/30"
                  >

                    <td className="px-4 py-5">

                      <div className="flex items-center gap-3">

                        <div className="rounded-lg bg-blue-500/10 p-3 text-blue-400">
                          <Globe size={20} />
                        </div>

                        <div>

                          <p className="font-semibold text-white">
                            {item.domain}
                          </p>

                          <p className="mt-1 max-w-[220px] truncate text-xs text-slate-400">
                            {item.websiteTitle ||
                              item.url}
                          </p>

                        </div>

                      </div>

                    </td>

                    <td className="px-4 py-5">

                      <span
                        className={`font-bold ${getScoreColor(
                          item.overallScore
                        )}`}
                      >

                        {item.overallScore === null
                          ? "N/A"
                          : `${item.overallScore}/100`}

                      </span>

                    </td>

                    <td className="px-4 py-5">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyles[item.status]}`}
                      >
                        {item.status}
                      </span>

                    </td>

                    <td className="px-4 py-5 text-slate-300">

                      {item.overallScore === null
                        ? "N/A"
                        : item.issueSummary?.total ??
                          0}

                    </td>

                    <td className="px-4 py-5 text-slate-300">

                      {item.overallScore === null
                        ? "N/A"
                        : `${item.checkStatistics?.coverage ?? 0}%`}

                    </td>

                    <td className="whitespace-nowrap px-4 py-5 text-slate-400">

                      {new Date(
                        item.createdAt
                      ).toLocaleDateString()}

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

    </div>
  );
}

export default Dashboard;