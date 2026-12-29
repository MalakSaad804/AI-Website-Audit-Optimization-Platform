import { useState, useId } from "react";

import {
  Search,
  Gauge,
  Accessibility,
  Smartphone,
  ShieldCheck,
  FileText,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MinusCircle,
  Lightbulb,
  ClipboardList,
  ListFilter,
  RotateCcw,
} from "lucide-react";

import AuditCategoryMetrics from "./AuditCategoryMetrics";

import type {
  AuditCategory,
  CategoryAnalysis,
  CheckStatus,
  IssueSeverity,
  IssuePriority,
} from "../types/audit";

// ==========================================
// Component Props and Filter Types
// ==========================================

interface AuditCategoryDetailsProps {
  category: AuditCategory;
  analysis: CategoryAnalysis;
}

type SeverityFilter = "all" | IssuePriority;

type StatusFilter = "all" | CheckStatus;

// ==========================================
// Category Configuration
// ==========================================

const categoryConfig = {
  seo: {
    title: "SEO Analysis",
    icon: Search,
  },
  performance: {
    title: "Performance Analysis",
    icon: Gauge,
  },
  accessibility: {
    title: "Accessibility Analysis",
    icon: Accessibility,
  },
  mobile: {
    title: "Mobile Responsiveness",
    icon: Smartphone,
  },
  security: {
    title: "Security Analysis",
    icon: ShieldCheck,
  },
  content: {
    title: "Content Quality",
    icon: FileText,
  },
};

// ==========================================
// Check Status Configuration
// ==========================================

const checkStatusConfig = {
  passed: {
    label: "Passed",
    icon: CheckCircle2,
    color: "text-green-400",
    background: "bg-green-500/10",
    border: "border-green-500/20",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    color: "text-red-400",
    background: "bg-red-500/10",
    border: "border-red-500/20",
  },
  warning: {
    label: "Warning",
    icon: AlertTriangle,
    color: "text-yellow-400",
    background: "bg-yellow-500/10",
    border: "border-yellow-500/20",
  },
  not_tested: {
    label: "Not Tested",
    icon: MinusCircle,
    color: "text-slate-400",
    background: "bg-slate-500/10",
    border: "border-slate-600/30",
  },
};

// ==========================================
// Severity Configuration
// ==========================================

const severityStyles: Record<IssueSeverity, string> = {
  critical: "bg-red-500/15 text-red-400",
  high: "bg-orange-500/15 text-orange-400",
  medium: "bg-yellow-500/15 text-yellow-400",
  low: "bg-blue-500/15 text-blue-400",
  info: "bg-slate-500/15 text-slate-400",
};

const severityOptions: {
  value: SeverityFilter;
  label: string;
}[] = [
  { value: "all", label: "All Severities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const statusOptions: {
  value: StatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All Checks" },
  { value: "passed", label: "Passed" },
  { value: "failed", label: "Failed" },
  { value: "warning", label: "Warnings" },
  { value: "not_tested", label: "Not Tested" },
];

// ==========================================
// Score Helpers
// ==========================================

function getScoreColor(score: number | null) {
  if (score === null) return "text-slate-400";
  if (score >= 90) return "text-green-400";
  if (score >= 70) return "text-blue-400";
  if (score >= 50) return "text-yellow-400";

  return "text-red-400";
}

function getProgressColor(score: number | null) {
  if (score === null) return "bg-slate-600";
  if (score >= 90) return "bg-green-500";
  if (score >= 70) return "bg-blue-500";
  if (score >= 50) return "bg-yellow-500";

  return "bg-red-500";
}

// ==========================================
// Filter Button Styles
// ==========================================

function getFilterButtonStyle(active: boolean) {
  const base =
    "rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-400";

  return active
    ? `${base} border-blue-400/40 bg-blue-500/20 text-blue-300`
    : `${base} border-slate-700 bg-slate-800/50 text-slate-300 hover:border-blue-400/30 hover:text-white`;
}

// ==========================================
// Audit Category Details
// ==========================================

function AuditCategoryDetails({
  category,
  analysis,
}: AuditCategoryDetailsProps) {
  const [expanded, setExpanded] = useState(false);

  const [severityFilter, setSeverityFilter] =
    useState<SeverityFilter>("all");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const panelId = useId();

  const config = categoryConfig[category];

  const CategoryIcon = config.icon;

  const checks = analysis.checks || [];

  // ========================================
  // Check Statistics
  // ========================================

  const passedChecks = checks.filter(
    (check) => check.status === "passed"
  ).length;

  const failedChecks = checks.filter(
    (check) => check.status === "failed"
  ).length;

  const warningChecks = checks.filter(
    (check) => check.status === "warning"
  ).length;

  const notTestedChecks = checks.filter(
    (check) => check.status === "not_tested"
  ).length;

  const testedChecks =
    passedChecks + failedChecks + warningChecks;

  const coverage =
    checks.length > 0
      ? Math.round(
          (testedChecks / checks.length) * 100
        )
      : null;

  // ========================================
  // Detected Issues
  // ========================================

  const issues = checks.filter(
    (check) =>
      check.status === "failed" ||
      check.status === "warning"
  );

  const severityCounts: Record<IssuePriority, number> = {
    critical: issues.filter(
      (check) => check.severity === "critical"
    ).length,

    high: issues.filter(
      (check) => check.severity === "high"
    ).length,

    medium: issues.filter(
      (check) => check.severity === "medium"
    ).length,

    low: issues.filter(
      (check) => check.severity === "low"
    ).length,
  };

  const statusCounts: Record<CheckStatus, number> = {
    passed: passedChecks,
    failed: failedChecks,
    warning: warningChecks,
    not_tested: notTestedChecks,
  };

  // ========================================
  // Filter Individual Checks
  // ========================================

  const filteredChecks = checks
    .map((check, index) => ({
      check,
      originalIndex: index,
    }))
    .filter(({ check }) => {
      const isIssue =
        check.status === "failed" ||
        check.status === "warning";

      const matchesSeverity =
        severityFilter === "all" ||
        (isIssue &&
          check.severity === severityFilter);

      const matchesStatus =
        statusFilter === "all" ||
        check.status === statusFilter;

      return matchesSeverity && matchesStatus;
    });

  const hasActiveFilters =
    severityFilter !== "all" ||
    statusFilter !== "all";

  function resetFilters() {
    setSeverityFilter("all");
    setStatusFilter("all");
  }

  function handleSeverityChange(
    value: SeverityFilter
  ) {
    setSeverityFilter(value);

    // Passed and untested checks are not issues.
    if (
      value !== "all" &&
      (statusFilter === "passed" ||
        statusFilter === "not_tested")
    ) {
      setStatusFilter("all");
    }
  }

  function handleStatusChange(value: StatusFilter) {
    setStatusFilter(value);

    if (
      value === "passed" ||
      value === "not_tested"
    ) {
      setSeverityFilter("all");
    }
  }

  // ========================================
  // Category Score
  // ========================================

  const safeScore =
    typeof analysis.score === "number" &&
    Number.isFinite(analysis.score)
      ? Math.max(0, Math.min(100, analysis.score))
      : null;

  const statistics: {
    label: string;
    value: number;
    status: CheckStatus;
  }[] = [
    {
      label: "Passed",
      value: passedChecks,
      status: "passed",
    },
    {
      label: "Failed",
      value: failedChecks,
      status: "failed",
    },
    {
      label: "Warnings",
      value: warningChecks,
      status: "warning",
    },
    {
      label: "Not Tested",
      value: notTestedChecks,
      status: "not_tested",
    },
  ];

  return (
    <article className="premium-card min-w-0 overflow-hidden">

      {/* Expandable Category Header */}

      <button
        type="button"
        onClick={() =>
          setExpanded((previous) => !previous)
        }
        aria-expanded={expanded}
        aria-controls={panelId}
        className="block w-full rounded-xl p-4 text-left transition-colors hover:bg-blue-500/5 focus-visible:outline-2 focus-visible:outline-blue-400 sm:p-6"
      >
        <span className="flex items-center gap-3 sm:gap-4">

          <span className="shrink-0 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-blue-400">
            <CategoryIcon size={24} />
          </span>

          <span className="min-w-0 flex-1">

            <span className="block break-words text-sm font-bold text-white sm:text-lg">
              {config.title}
            </span>

            <span className="mt-2 flex flex-wrap items-center gap-2 text-xs">

              <span className="capitalize text-slate-300">
                {analysis.status}
              </span>

              <span className="text-slate-500">
                |
              </span>

              <span className="text-slate-400">
                {checks.length} checks
              </span>

              <span className="text-slate-500">
                |
              </span>

              <span className="text-orange-400">
                {issues.length} issues
              </span>

            </span>

          </span>

          <span className="shrink-0 text-right">

            <span
              className={`text-xl font-bold sm:text-2xl ${getScoreColor(
                safeScore
              )}`}
            >
              {safeScore === null
                ? "N/A"
                : safeScore}
            </span>

            {safeScore !== null && (
              <span className="text-xs text-slate-400">
                /100
              </span>
            )}

          </span>

          <span className="shrink-0 text-blue-400">

            {expanded ? (
              <ChevronUp size={20} />
            ) : (
              <ChevronDown size={20} />
            )}

          </span>

        </span>

        {/* Category Progress */}

        <span
          className="mt-5 block h-2 overflow-hidden rounded-full bg-slate-800"
          aria-hidden="true"
        >
          <span
            className={`block h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${getProgressColor(
              safeScore
            )}`}
            style={{
              width: `${safeScore ?? 0}%`,
            }}
          />
        </span>

        <span className="mt-3 block text-xs font-medium text-blue-400">
          {expanded
            ? "Hide Detailed Analysis"
            : "View Detailed Analysis"}
        </span>

      </button>

      {/* Expandable Report Content */}

      <div id={panelId} hidden={!expanded}>

        {expanded && (

          <div className="space-y-6 border-t border-slate-700/60 p-4 sm:p-6">

            {/* Category Summary */}

            <div>

              <h4 className="font-semibold text-white">
                Analysis Summary
              </h4>

              <p className="mt-2 break-words text-sm leading-relaxed text-slate-300">
                {analysis.summary ||
                  "No category summary is available."}
              </p>

            </div>

            {/* Check Statistics */}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

              {statistics.map((item) => {
                const statusConfig =
                  checkStatusConfig[item.status];

                const StatusIcon = statusConfig.icon;

                return (
                  <div
                    key={item.status}
                    className={`min-w-0 rounded-xl border p-3 ${statusConfig.background} ${statusConfig.border}`}
                  >

                    <div className="flex items-center gap-2">

                      <StatusIcon
                        size={16}
                        className={`shrink-0 ${statusConfig.color}`}
                      />

                      <span className="text-xs text-slate-300">
                        {item.label}
                      </span>

                    </div>

                    <p
                      className={`mt-2 text-2xl font-bold ${statusConfig.color}`}
                    >
                      {item.value}
                    </p>

                  </div>
                );
              })}

            </div>

            {/* Category Coverage */}

            <div className="rounded-xl border border-blue-400/15 bg-blue-500/5 p-4">

              <div className="flex flex-wrap items-center justify-between gap-2">

                <span className="text-sm font-medium text-slate-300">
                  Category Test Coverage
                </span>

                <span className="font-bold text-blue-400">
                  {coverage === null
                    ? "N/A"
                    : `${coverage}%`}
                </span>

              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{
                    width: `${coverage ?? 0}%`,
                  }}
                />

              </div>

              <p className="mt-2 text-xs text-slate-400">
                {testedChecks} of {checks.length} checks
                evaluated.
              </p>

            </div>

            {/* Category-Specific Metrics */}

            <AuditCategoryMetrics
              category={category}
              metrics={analysis.metrics || {}}
            />

            {/* Issue Severity Summary */}

            <section className="space-y-3">

              <div className="flex flex-wrap items-center justify-between gap-2">

                <h4 className="font-semibold text-white">
                  Category Issues
                </h4>

                <span className="text-sm text-slate-400">
                  {issues.length} detected issues
                </span>

              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                {(
                  [
                    "critical",
                    "high",
                    "medium",
                    "low",
                  ] as const
                ).map((severity) => (

                  <div
                    key={severity}
                    className={`min-w-0 rounded-xl border border-slate-700/50 p-4 ${severityStyles[severity]}`}
                  >

                    <p className="text-xs font-medium capitalize">
                      {severity}
                    </p>

                    <p className="mt-2 text-2xl font-bold">
                      {severityCounts[severity]}
                    </p>

                  </div>

                ))}

              </div>

            </section>

            {/* Individual Audit Checks */}

            <section className="min-w-0 space-y-4">

              <div className="flex flex-wrap items-center gap-2">

                <ClipboardList
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <h4 className="font-semibold text-white">
                  Individual Audit Checks
                </h4>

                <span className="rounded-lg bg-slate-800 px-2 py-1 text-xs text-slate-300">
                  {checks.length}
                </span>

              </div>

              {/* Filter Controls */}

              {checks.length > 0 && (

                <div className="space-y-5 rounded-xl border border-slate-700/60 bg-slate-900/40 p-4">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div className="flex items-center gap-2">

                      <ListFilter
                        size={19}
                        className="shrink-0 text-blue-400"
                      />

                      <h5 className="text-sm font-semibold text-white">
                        Filter Audit Checks
                      </h5>

                    </div>

                    <button
                      type="button"
                      onClick={resetFilters}
                      disabled={!hasActiveFilters}
                      className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <RotateCcw size={14} />

                      Reset Filters
                    </button>

                  </div>

                  {/* Severity Filters */}

                  <div>

                    <p className="mb-3 text-xs font-medium text-slate-400">
                      Issue Severity
                    </p>

                    <div
                      role="group"
                      aria-label="Filter by issue severity"
                      className="flex flex-wrap gap-2"
                    >

                      {severityOptions.map((option) => {

                        const count =
                          option.value === "all"
                            ? checks.length
                            : severityCounts[option.value];

                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={
                              severityFilter ===
                              option.value
                            }
                            onClick={() =>
                              handleSeverityChange(
                                option.value
                              )
                            }
                            className={getFilterButtonStyle(
                              severityFilter ===
                                option.value
                            )}
                          >
                            {option.label} ({count})
                          </button>
                        );
                      })}

                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      Specific severity filters apply
                      only to failed checks and warnings.
                    </p>

                  </div>

                  {/* Status Filters */}

                  <div>

                    <p className="mb-3 text-xs font-medium text-slate-400">
                      Check Status
                    </p>

                    <div
                      role="group"
                      aria-label="Filter by check status"
                      className="flex flex-wrap gap-2"
                    >

                      {statusOptions.map((option) => {

                        const count =
                          option.value === "all"
                            ? checks.length
                            : statusCounts[option.value];

                        return (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={
                              statusFilter ===
                              option.value
                            }
                            onClick={() =>
                              handleStatusChange(
                                option.value
                              )
                            }
                            className={getFilterButtonStyle(
                              statusFilter ===
                                option.value
                            )}
                          >
                            {option.label} ({count})
                          </button>
                        );
                      })}

                    </div>

                  </div>

                  {/* Filter Results Count */}

                  <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 pt-4"
                  >

                    <p className="text-xs text-slate-400">
                      Showing{" "}
                      <span className="font-bold text-blue-300">
                        {filteredChecks.length}
                      </span>{" "}
                      of {checks.length} audit checks
                    </p>

                    {hasActiveFilters && (
                      <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                        Filters Active
                      </span>
                    )}

                  </div>

                </div>

              )}

              {/* Empty Results State */}

              {filteredChecks.length === 0 ? (

                <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 p-8 text-center">

                  <MinusCircle
                    size={32}
                    className="mx-auto text-slate-500"
                  />

                  <h5 className="mt-3 font-semibold text-white">
                    {checks.length === 0
                      ? "No Audit Checks Available"
                      : "No Matching Checks"}
                  </h5>

                  <p className="mt-2 text-sm text-slate-400">
                    {checks.length === 0
                      ? "No individual checks are available for this category."
                      : "No audit checks match your selected filters."}
                  </p>

                  {hasActiveFilters && (

                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mx-auto mt-4 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
                    >
                      <RotateCcw size={15} />

                      Clear Filters
                    </button>

                  )}

                </div>

              ) : (

                <div className="space-y-3">

                  {filteredChecks.map(
                    ({ check, originalIndex }) => {

                      const statusConfig =
                        checkStatusConfig[check.status];

                      const StatusIcon =
                        statusConfig.icon;

                      const isIssue =
                        check.status === "failed" ||
                        check.status === "warning";

                      return (
                        <div
                          key={`${check.name}-${originalIndex}`}
                          className={`min-w-0 rounded-xl border p-4 ${statusConfig.border} ${statusConfig.background}`}
                        >

                          <div className="flex items-start gap-3">

                            <div className="shrink-0 pt-1">

                              <StatusIcon
                                size={21}
                                className={statusConfig.color}
                              />

                            </div>

                            <div className="min-w-0 flex-1">

                              <div className="flex flex-wrap items-center gap-2">

                                <h5 className="break-words font-semibold text-white">
                                  {check.name}
                                </h5>

                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusConfig.background} ${statusConfig.color}`}
                                >
                                  {statusConfig.label}
                                </span>

                                {isIssue &&
                                  check.severity !== "info" && (

                                    <span
                                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${severityStyles[check.severity]}`}
                                    >
                                      {check.severity}
                                    </span>

                                  )}

                              </div>

                              {/* Check Message */}

                              <p className="mt-2 break-words text-sm leading-relaxed text-slate-300">
                                {check.message ||
                                  "No additional details available."}
                              </p>

                              {/* Recommended Solution */}

                              {check.status !== "passed" &&
                                check.recommendation && (

                                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-blue-400/15 bg-slate-900/40 p-3">

                                    <Lightbulb
                                      size={17}
                                      className="mt-0.5 shrink-0 text-yellow-400"
                                    />

                                    <div className="min-w-0">

                                      <p className="text-xs font-semibold text-blue-300">
                                        {check.status ===
                                        "not_tested"
                                          ? "Suggested Verification"
                                          : "Recommended Solution"}
                                      </p>

                                      <p className="mt-1 break-words text-sm leading-relaxed text-slate-300">
                                        {check.recommendation}
                                      </p>

                                    </div>

                                  </div>

                                )}

                            </div>

                          </div>

                        </div>
                      );
                    }
                  )}

                </div>

              )}

            </section>

            {/* Partial Category Notice */}

            {analysis.status === "partial" && (

              <div className="flex items-start gap-3 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4">

                <AlertTriangle
                  size={19}
                  className="shrink-0 text-yellow-400"
                />

                <p className="text-xs leading-relaxed text-yellow-200">
                  This category has partial results.
                  Untested checks are not counted as
                  passed or failed. Additional analysis
                  may be required.
                </p>

              </div>

            )}

          </div>

        )}

      </div>

    </article>
  );
}

export default AuditCategoryDetails;