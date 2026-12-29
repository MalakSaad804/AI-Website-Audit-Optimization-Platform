import { BarChart3, MinusCircle } from "lucide-react";
import type { AuditCategory } from "../types/audit";

interface AuditCategoryMetricsProps {
  category: AuditCategory;
  metrics: Record<string, unknown>;
}

const categoryTitles: Record<AuditCategory, string> = {
  seo: "SEO Metrics",
  performance: "Performance Metrics",
  accessibility: "Accessibility Metrics",
  mobile: "Mobile Responsiveness Metrics",
  security: "Security Metrics",
  content: "Content Quality Metrics",
};

const excludedMetrics = new Set([
  "analysisType",
  "passedChecks",
  "failedChecks",
  "warningChecks",
  "notTestedChecks",
  "totalChecks",
]);

const untestedMetrics = new Set([
  "firstContentfulPaint",
  "largestContentfulPaint",
  "cumulativeLayoutShift",
  "totalBlockingTime",
  "speedIndex",
  "lighthouseScore",
  "colorContrast",
  "keyboardNavigation",
  "axeViolations",
  "lighthouseAccessibilityScore",
  "isMobileFriendly",
  "horizontalOverflow",
  "smallTouchTargets",
  "smallTextElements",
  "mobileScreenshot",
  "testedViewports",
  "certificateExpiry",
  "tlsVersion",
  "vulnerabilityScan",
  "originalityScore",
  "factualAccuracy",
  "aiContentQualityScore",
  "readabilityScore",
  "readabilityLevel",
]);

const metricLabels: Record<string, string> = {
  title: "Page Title",
  titleLength: "Title Length",
  description: "Meta Description",
  descriptionLength: "Description Length",
  canonical: "Canonical URL",
  language: "Page Language",
  robots: "Robots Directives",
  headingCounts: "Heading Distribution",
  responseTime: "HTML Response Time",
  totalResponseTime: "Total Fetch Time",
  pageSize: "HTML Size",
  pageSizeKB: "HTML Page Size",
  totalScripts: "Script Elements",
  blockingScripts: "Potential Blocking Scripts",
  lazyImages: "Lazy Loading Images",
  firstContentfulPaint: "First Contentful Paint (FCP)",
  largestContentfulPaint: "Largest Contentful Paint (LCP)",
  cumulativeLayoutShift: "Cumulative Layout Shift (CLS)",
  totalBlockingTime: "Total Blocking Time (TBT)",
  lighthouseScore: "Lighthouse Score",
  missingAlt: "Missing Alt Attributes",
  unlabeledFields: "Unlabeled Form Fields",
  duplicateIds: "Duplicate IDs",
  viewport: "Viewport Configuration",
  hasViewport: "Viewport Detected",
  hasDeviceWidth: "Device Width Configured",
  isMobileFriendly: "Mobile Friendly",
  isHTTPS: "HTTPS Enabled",
  hstsEnabled: "HSTS Enabled",
  hstsMaxAge: "HSTS Max Age",
  cspDetected: "CSP Detected",
  mixedContentCount: "Potential Mixed Content Resources",
  tlsCertificateVerified: "TLS Certificate Verified",
  tlsVersion: "TLS Version",
  textToHtmlRatio: "Text to HTML Ratio",
  aiContentQualityScore: "AI Content Quality Score",
};

const metricUnits: Record<string, string> = {
  titleLength: "characters",
  descriptionLength: "characters",
  responseTime: "ms",
  totalResponseTime: "ms",
  pageSize: "bytes",
  pageSizeKB: "KB",
  firstContentfulPaint: "ms",
  largestContentfulPaint: "ms",
  totalBlockingTime: "ms",
  speedIndex: "ms",
  hstsMaxAge: "seconds",
  averageSentenceLength: "words",
};

const wideMetrics = new Set([
  "title",
  "description",
  "canonical",
  "headingCounts",
  "viewport",
  "cacheControl",
  "referrerPolicy",
  "topKeywords",
  "testedViewports",
]);

function formatLabel(key: string): string {
  if (/^h[1-6]$/i.test(key)) {
    return key.toUpperCase();
  }

  return (
    metricLabels[key] ||
    key
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
      .replace(/_/g, " ")
      .replace(/^./, (character) =>
        character.toUpperCase()
      )
  );
}

function formatValue(
  key: string,
  value: unknown,
  depth = 0
): string {
  if (value === undefined) {
    return "Unavailable";
  }

  if (value === null) {
    return untestedMetrics.has(key)
      ? "Not Tested"
      : "Not Available";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return "Unavailable";
    }

    const formatted = value.toLocaleString("en-US", {
      maximumFractionDigits: 3,
    });

    return metricUnits[key]
      ? `${formatted} ${metricUnits[key]}`
      : formatted;
  }

  if (typeof value === "string") {
    const text = value.trim();

    if (!text) {
      return "Not Detected";
    }

    if (key === "mobileScreenshot") {
      return "Screenshot Recorded";
    }

    return text.length > 1000
      ? `${text.slice(0, 1000)}...`
      : text;
  }

  if (depth >= 3) {
    return "Additional data recorded";
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return untestedMetrics.has(key)
        ? "Not Tested"
        : "None Recorded";
    }

    const items = value
      .slice(0, 20)
      .map((item) =>
        formatValue("", item, depth + 1)
      );

    if (value.length > 20) {
      items.push(`+${value.length - 20} more`);
    }

    return items.join(" | ");
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);

    if (entries.length === 0) {
      return "None Recorded";
    }

    return entries
      .slice(0, 20)
      .map(
        ([entryKey, entryValue]) =>
          `${formatLabel(entryKey)}: ${formatValue(
            entryKey,
            entryValue,
            depth + 1
          )}`
      )
      .join(" | ");
  }

  return "Unavailable";
}

function AuditCategoryMetrics({
  category,
  metrics,
}: AuditCategoryMetricsProps) {
  const safeMetrics = metrics || {};

  const entries = Object.entries(safeMetrics).filter(
    ([key]) => !excludedMetrics.has(key)
  );

  const analysisType =
    typeof safeMetrics.analysisType === "string"
      ? safeMetrics.analysisType
      : null;

  return (
    <section className="min-w-0 space-y-4">
      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3
            size={21}
            className="shrink-0 text-blue-400"
          />

          <h4 className="font-semibold text-white">
            {categoryTitles[category]}
          </h4>
        </div>

        {analysisType && (
          <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs capitalize text-blue-300">
            {analysisType} analysis
          </span>
        )}
      </div>

      <p className="text-xs leading-relaxed text-slate-400">
        Actual measurements and observations collected
        during the website audit.
      </p>

      {/* Metrics Grid */}

      {entries.length === 0 ? (
        <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 p-5 text-center">
          <MinusCircle
            size={26}
            className="mx-auto text-slate-500"
          />

          <p className="mt-2 text-sm text-slate-400">
            No category metrics are available.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map(([key, value]) => {
            const unavailable =
              value === null ||
              value === undefined ||
              (typeof value === "string" &&
                !value.trim()) ||
              (Array.isArray(value) &&
                value.length === 0);

            return (
              <div
                key={key}
                className={`min-w-0 rounded-xl border border-slate-700/60 bg-slate-800/40 p-4 ${
                  wideMetrics.has(key)
                    ? "sm:col-span-2 xl:col-span-3"
                    : ""
                }`}
              >
                <p className="text-xs font-medium leading-relaxed text-slate-400">
                  {formatLabel(key)}
                </p>

                <p
                  className={`mt-2 whitespace-pre-wrap break-words text-sm font-semibold leading-relaxed ${
                    unavailable
                      ? "text-slate-400"
                      : "text-blue-300"
                  }`}
                  style={{
                    overflowWrap: "anywhere",
                  }}
                >
                  {formatValue(key, value)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Analysis Notice */}

      {analysisType === "static" && (
        <div className="rounded-xl border border-blue-400/15 bg-blue-500/5 p-3">
          <p className="text-xs leading-relaxed text-slate-400">
            Static metrics are based on fetched HTML
            and available response data. They do not
            represent a complete rendered-browser test.
          </p>
        </div>
      )}

      {analysisType === "passive" && (
        <div className="rounded-xl border border-blue-400/15 bg-blue-500/5 p-3">
          <p className="text-xs leading-relaxed text-slate-400">
            Passive security observations do not
            establish that a website is free from
            vulnerabilities.
          </p>
        </div>
      )}
    </section>
  );
}

export default AuditCategoryMetrics;