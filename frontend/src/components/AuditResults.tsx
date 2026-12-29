import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  Gauge,
  Accessibility,
  Smartphone,
  ShieldCheck,
  FileText,
  Clock,
  ExternalLink,
  ClipboardList,
} from "lucide-react";

import ScoreRing from "./ScoreRing";
import AuditCategoryDetails from "./AuditCategoryDetails";
import AuditRecommendations from "./AuditRecommendations";

import type {
  Audit,
  AuditCategory,
} from "../types/audit";

// ==========================================
// Component Props
// ==========================================

interface AuditResultsProps {
  audit: Audit;
  onNewAudit?: () => void;
}

// ==========================================
// Category Configuration
// ==========================================

const categoryIcons = {
  seo: Search,
  performance: Gauge,
  accessibility: Accessibility,
  mobile: Smartphone,
  security: ShieldCheck,
  content: FileText,
};

const categoryLabels: Record<AuditCategory, string> = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  mobile: "Mobile Friendly",
  security: "Security",
  content: "Content Quality",
};

const categoryOrder: AuditCategory[] = [
  "seo",
  "performance",
  "accessibility",
  "mobile",
  "security",
  "content",
];

// ==========================================
// Reusable Statistics Component
// ==========================================

interface StatisticItem {
  label: string;
  value: number;
  color: string;
}

interface StatisticsGridProps {
  items: StatisticItem[];
}

function StatisticsGrid({
  items,
}: StatisticsGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">

      {items.map((item) => (

        <div
          key={item.label}
          className="min-w-0 rounded-lg bg-slate-800/60 p-4"
        >

          <p className="text-sm text-slate-400">
            {item.label}
          </p>

          <p
            className={`mt-2 text-2xl font-bold sm:text-3xl ${item.color}`}
          >
            {item.value}
          </p>

        </div>

      ))}

    </div>
  );
}

// ==========================================
// Safe Website Link
// ==========================================

function getSafeWebsiteLink(
  value: string
): string | undefined {
  try {
    const parsed = new URL(value);

    if (
      parsed.protocol !== "http:" &&
      parsed.protocol !== "https:"
    ) {
      return undefined;
    }

    if (parsed.username || parsed.password) {
      return undefined;
    }

    return parsed.href;
  } catch {
    return undefined;
  }
}

// ==========================================
// Audit Results Component
// ==========================================

function AuditResults({
  audit,
  onNewAudit,
}: AuditResultsProps) {
  const isEvaluated =
    audit.status === "completed" ||
    audit.status === "partial";

  const websiteLink = getSafeWebsiteLink(
    audit.finalUrl || audit.url
  );

  // ========================================
  // Unavailable Results
  // ========================================

  if (!isEvaluated) {
    return (
      <section className="premium-card p-5 sm:p-6">

        <div className="flex items-start gap-3">

          <AlertCircle
            size={24}
            className="shrink-0 text-yellow-400"
          />

          <div className="min-w-0">

            <h2 className="text-xl font-bold text-white">
              Audit Results Unavailable
            </h2>

            <p className="mt-2 break-words text-sm text-slate-300">
              {audit.errorMessage ||
                "This audit does not have evaluated results yet."}
            </p>

            <p className="mt-3 text-sm capitalize text-slate-400">
              Status: {audit.status}
            </p>

            {onNewAudit && (

              <button
                type="button"
                onClick={onNewAudit}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700"
              >
                New Audit
              </button>

            )}

          </div>

        </div>

      </section>
    );
  }

  // ========================================
  // Check Statistics
  // ========================================

  const checkItems: StatisticItem[] = [
    {
      label: "Total Checks",
      value: audit.checkStatistics.totalChecks,
      color: "text-white",
    },
    {
      label: "Passed",
      value: audit.checkStatistics.passedChecks,
      color: "text-green-400",
    },
    {
      label: "Failed",
      value: audit.checkStatistics.failedChecks,
      color: "text-red-400",
    },
    {
      label: "Warnings",
      value: audit.checkStatistics.warningChecks,
      color: "text-yellow-400",
    },
    {
      label: "Not Tested",
      value: audit.checkStatistics.notTestedChecks,
      color: "text-slate-400",
    },
  ];

  // ========================================
  // Issue Statistics
  // ========================================

  const issueItems: StatisticItem[] = [
    {
      label: "Total Issues",
      value: audit.issueSummary.total,
      color: "text-white",
    },
    {
      label: "Critical",
      value: audit.issueSummary.critical,
      color: "text-red-400",
    },
    {
      label: "High",
      value: audit.issueSummary.high,
      color: "text-orange-400",
    },
    {
      label: "Medium",
      value: audit.issueSummary.medium,
      color: "text-yellow-400",
    },
    {
      label: "Low",
      value: audit.issueSummary.low,
      color: "text-blue-400",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* Results Header */}

      <section className="premium-card p-5 sm:p-6">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div className="min-w-0 flex-1">

            <div className="flex items-center gap-2">

              <CheckCircle2
                size={22}
                className="shrink-0 text-green-400"
              />

              <h2 className="text-xl font-bold text-white">
                {audit.status === "partial"
                  ? "Audit Analysis Finished"
                  : "Audit Completed"}
              </h2>

            </div>

            <h3 className="mt-3 break-words text-lg font-semibold text-white">
              {audit.websiteTitle || audit.domain}
            </h3>

            {websiteLink ? (

              <a
                href={websiteLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 flex items-center gap-2 break-all text-sm text-blue-400 hover:text-blue-300"
              >

                {audit.domain}

                <ExternalLink
                  size={14}
                  className="shrink-0"
                />

              </a>

            ) : (

              <p className="mt-1 break-all text-sm text-slate-400">
                {audit.domain}
              </p>

            )}

          </div>

          {onNewAudit && (

            <button
              type="button"
              onClick={onNewAudit}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white transition-all hover:bg-blue-700"
            >

              <RefreshCw size={17} />

              New Audit

            </button>

          )}

        </div>

        {/* Partial Audit Notice */}

        {audit.status === "partial" && (

          <div className="mt-5 flex items-start gap-3 rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-4">

            <AlertCircle
              size={20}
              className="shrink-0 text-yellow-400"
            />

            <p className="text-sm leading-relaxed text-yellow-200">
              This is a partial audit. Scores are based
              on the checks that could be evaluated.
              Some browser-based tests have not been
              performed.
            </p>

          </div>

        )}

      </section>

      {/* Overall Website Score */}

      <section className="premium-card p-5 sm:p-6">

        <div className="grid items-center gap-8 lg:grid-cols-2">

          <div className="flex justify-center">

            <ScoreRing
              score={audit.overallScore}
              label="Overall Website Health"
              size={200}
            />

          </div>

          <div className="min-w-0 space-y-4">

            <div>

              <p className="text-sm text-slate-400">
                Website Health Status
              </p>

              <h2 className="mt-1 text-2xl font-bold text-white">
                {audit.healthStatus}
              </h2>

            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              {audit.summary}
            </p>

            <div className="grid grid-cols-2 gap-3">

              <div className="rounded-lg bg-slate-800/60 p-4">

                <p className="text-xs text-slate-400">
                  Test Coverage
                </p>

                <p className="mt-1 text-2xl font-bold text-blue-400">
                  {audit.checkStatistics.coverage}%
                </p>

              </div>

              <div className="rounded-lg bg-slate-800/60 p-4">

                <p className="flex items-center gap-1 text-xs text-slate-400">

                  <Clock
                    size={14}
                    className="shrink-0"
                  />

                  Audit Duration

                </p>

                <p className="mt-1 text-2xl font-bold text-white">
                  {audit.duration == null
                    ? "N/A"
                    : `${(
                        audit.duration / 1000
                      ).toFixed(2)}s`}
                </p>

              </div>

            </div>

          </div>

        </div>

      </section>

      {/* Category Score Cards */}

      <section>

        <h2 className="mb-4 text-xl font-bold text-white">
          Audit Category Scores
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

          {audit.categoryScores.map((category) => {
            const Icon =
              categoryIcons[category.category];

            return (
              <article
                key={category.category}
                className="premium-card min-w-0 space-y-4 p-5"
              >

                <div className="flex items-center gap-3">

                  <div className="shrink-0 rounded-lg bg-blue-500/15 p-3 text-blue-400">

                    <Icon size={22} />

                  </div>

                  <h3 className="font-semibold text-white">
                    {categoryLabels[category.category]}
                  </h3>

                </div>

                <ScoreRing
                  score={category.score}
                  label={category.label}
                  size={125}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 pt-3">

                  <span className="text-xs text-slate-400">
                    Weight: {category.weight}%
                  </span>

                  <span className="text-xs capitalize text-slate-300">
                    {category.status}
                  </span>

                </div>

              </article>
            );
          })}

        </div>

      </section>

      {/* Audit Check Statistics */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="mb-5 text-xl font-bold text-white">
          Audit Check Statistics
        </h2>

        <StatisticsGrid items={checkItems} />

      </section>

      {/* Detected Issues */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="mb-5 text-xl font-bold text-white">
          Detected Issues
        </h2>

        <StatisticsGrid items={issueItems} />

      </section>

      {/* Detailed Category Analysis */}

      <section className="space-y-4">

        <div className="flex items-start gap-3">

          <div className="shrink-0 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-blue-400">

            <ClipboardList size={24} />

          </div>

          <div className="min-w-0">

            <h2 className="text-xl font-bold text-white">
              Detailed Category Analysis
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Expand each category to explore individual
              audit checks, findings and recommended
              solutions.
            </p>

          </div>

        </div>

        <div className="space-y-4">

          {categoryOrder.map((category) => (

            <AuditCategoryDetails
              key={`${audit._id}-${category}`}
              category={category}
              analysis={audit[category]}
            />

          ))}

        </div>

      </section>

      {/* Optimization Recommendations */}

      <AuditRecommendations
        key={audit._id}
        recommendations={audit.recommendations || []}
      />

    </div>
  );
}

export default AuditResults;