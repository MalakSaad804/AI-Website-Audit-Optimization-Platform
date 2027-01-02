import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  FileText,
  Download,
  Eye,
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  ShieldCheck,
  ScanSearch,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import auditApi, {
  getAuditErrorMessage,
} from "../api/auditApi";

import {
  downloadAndSaveAuditPDF,
  getReportErrorMessage,
  isReportRequestCancelled,
  formatReportFileSize,
} from "../api/reportApi";

import type {
  AuditHistoryItem,
} from "../types/audit";

// ==========================================
// Configuration
// ==========================================

const PAGE_SIZE = 10;

type ReportFilter =
  | "all"
  | "completed"
  | "partial";

// ==========================================
// Reports Page
// ==========================================

function Reports() {
  const navigate = useNavigate();

  const [reports, setReports] =
    useState<AuditHistoryItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] =
    useState<ReportFilter>("all");

  const [page, setPage] =
    useState(1);

  const [hasNextPage, setHasNextPage] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [downloadingId, setDownloadingId] =
    useState<string | null>(null);

  const [downloadError, setDownloadError] =
    useState("");

  const downloadRef =
    useRef<AbortController | null>(null);

  // ========================================
  // Search Debounce
  // ========================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  // ========================================
  // Fetch Reports
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchReports() {
      setLoading(true);
      setError("");
      setReports([]);
      setHasNextPage(false);

      try {
        const response = await auditApi.getAudits(
          {
            page,
            limit: PAGE_SIZE,
            search: debouncedSearch,
            status,
          },
          controller.signal
        );

        if (controller.signal.aborted) {
          return;
        }

        const items = response.audits;

        const availableReports = items.filter(
          (audit: AuditHistoryItem) =>
            (
              audit.status === "completed" ||
              audit.status === "partial"
            ) &&
            typeof audit.overallScore === "number" &&
            Number.isFinite(audit.overallScore) &&
            audit.overallScore >= 0 &&
            audit.overallScore <= 100
        );

        setReports(availableReports);

        setHasNextPage(
          items.length === PAGE_SIZE
        );
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        setError(
          getAuditErrorMessage(requestError)
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchReports();

    return () => controller.abort();
  }, [
    page,
    status,
    debouncedSearch,
    refreshKey,
  ]);

  // ========================================
  // Download Cleanup
  // ========================================

  useEffect(() => {
    return () => {
      downloadRef.current?.abort();
      downloadRef.current = null;
    };
  }, []);

  // ========================================
  // Current Page Statistics
  // ========================================

  const completedReports = reports.filter(
    (report) => report.status === "completed"
  ).length;

  const partialReports = reports.filter(
    (report) => report.status === "partial"
  ).length;

  // ========================================
  // PDF Download
  // ========================================

  async function handleDownload(
    auditId: string
  ) {
    if (downloadRef.current) {
      return;
    }

    const controller = new AbortController();

    downloadRef.current = controller;

    setDownloadingId(auditId);
    setDownloadError("");

    try {
      const result =
        await downloadAndSaveAuditPDF(
          auditId,
          controller.signal
        );

      if (
        controller.signal.aborted ||
        downloadRef.current !== controller
      ) {
        return;
      }

      const size = formatReportFileSize(
        result.fileSize
      );

      toast.success(
        result.aiIncluded
          ? `PDF ready (${size}). Saved analysis included.`
          : `PDF ready (${size}). Standard audit report.`
      );
    } catch (requestError) {
      if (
        controller.signal.aborted ||
        downloadRef.current !== controller ||
        isReportRequestCancelled(requestError)
      ) {
        return;
      }

      const message =
        await getReportErrorMessage(requestError);

      if (
        controller.signal.aborted ||
        downloadRef.current !== controller
      ) {
        return;
      }

      setDownloadError(message);

      toast.error(message);
    } finally {
      if (downloadRef.current === controller) {
        downloadRef.current = null;
        setDownloadingId(null);
      }
    }
  }

  // ========================================
  // Cancel Download
  // ========================================

  function cancelDownload() {
    downloadRef.current?.abort();
    downloadRef.current = null;

    setDownloadingId(null);
    setDownloadError("");

    toast("Download cancelled.");
  }

  // ========================================
  // Actions
  // ========================================

  function refreshReports() {
    setRefreshKey(
      (previous) => previous + 1
    );
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setStatus("all");
    setPage(1);
  }

  function getScoreColor(score: number) {
    if (score >= 80) {
      return "text-emerald-400";
    }

    if (score >= 50) {
      return "text-amber-400";
    }

    return "text-red-400";
  }

  // ========================================
  // Render
  // ========================================

  return (
    <div className="min-w-0 space-y-6">

      {/* Page Header */}

      <section className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <div className="flex items-center gap-3">

            <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3">

              <FileText
                size={28}
                className="text-blue-400"
              />

            </div>

            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Audit Reports
            </h1>

          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            View, manage and download professional
            website audit reports.
          </p>

        </div>

        <button
          type="button"
          onClick={refreshReports}
          disabled={loading}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
        >

          <RefreshCw
            size={17}
            className={
              loading
                ? "motion-safe:animate-spin"
                : ""
            }
          />

          Refresh Reports

        </button>

      </section>

      {/* Premium Hero */}

      <section className="premium-hero relative isolate overflow-hidden p-5 sm:p-8">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl"
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">

              <ShieldCheck size={14} />

              Professional Report Center

            </span>

            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
              Your Website Intelligence
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              Export detailed website performance,
              SEO, accessibility, security and
              optimization findings into professional
              PDF documents.
            </p>

          </div>

          <div className="hidden shrink-0 rounded-3xl border border-blue-400/20 bg-blue-500/10 p-7 shadow-2xl shadow-blue-900/30 motion-safe:transition-transform motion-safe:hover:-translate-y-2 sm:block">

            <FileText
              size={72}
              className="text-blue-400"
            />

          </div>

        </div>

      </section>

      {/* Statistics */}

      <section>

        <p className="mb-3 text-xs font-medium text-slate-400">
          Current Page Statistics
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="premium-card p-5 transition-colors hover:border-blue-400/30">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-400">
                Available Reports
              </p>

              <FileText
                size={22}
                className="text-blue-400"
              />

            </div>

            <h3 className="mt-4 text-3xl font-bold text-white">
              {loading ? "—" : reports.length}
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              Reports on this page
            </p>

          </div>

          <div className="premium-card p-5 transition-colors hover:border-emerald-400/30">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-400">
                Completed Audits
              </p>

              <FileCheck
                size={22}
                className="text-emerald-400"
              />

            </div>

            <h3 className="mt-4 text-3xl font-bold text-emerald-400">
              {loading ? "—" : completedReports}
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              Completed reports on this page
            </p>

          </div>

          <div className="premium-card p-5 transition-colors hover:border-amber-400/30">

            <div className="flex items-center justify-between">

              <p className="text-sm text-slate-400">
                Partial Audits
              </p>

              <AlertCircle
                size={22}
                className="text-amber-400"
              />

            </div>

            <h3 className="mt-4 text-3xl font-bold text-amber-400">
              {loading ? "—" : partialReports}
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              Partial reports on this page
            </p>

          </div>

        </div>

      </section>

      {/* Search and Filters */}

      <section className="premium-card p-4 sm:p-5">

        <div className="flex flex-col gap-3 lg:flex-row">

          <div className="relative min-w-0 flex-1">

            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="search"
              aria-label="Search reports"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search website reports..."
              className="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-900/70 py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
            />

          </div>

          <select
            aria-label="Filter report status"
            value={status}
            onChange={(event) => {
              setStatus(
                event.target.value as ReportFilter
              );
              setPage(1);
            }}
            className="min-h-12 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
          >

            <option value="all">
              All Reports
            </option>

            <option value="completed">
              Completed
            </option>

            <option value="partial">
              Partial
            </option>

          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >

            <RefreshCw size={16} />

            Reset

          </button>

        </div>

      </section>

      {/* Download Status */}

      {downloadingId && (

        <section
          role="status"
          className="premium-card flex flex-wrap items-center justify-between gap-4 border-blue-500/30 p-4"
        >

          <div className="flex items-center gap-3">

            <LoaderCircle
              size={23}
              className="shrink-0 text-blue-400 motion-safe:animate-spin"
            />

            <div>

              <p className="text-sm font-semibold text-blue-300">
                Generating PDF Report...
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Please wait while your report is prepared.
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={cancelDownload}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >

            <X size={16} />

            Cancel Download

          </button>

        </section>

      )}

      {/* Download Error */}

      {downloadError && (

        <section
          role="alert"
          className="premium-card flex items-start gap-3 border-red-500/30 p-4"
        >

          <AlertCircle
            size={22}
            className="shrink-0 text-red-400"
          />

          <div className="min-w-0 flex-1">

            <h3 className="font-semibold text-red-300">
              PDF Download Failed
            </h3>

            <p className="mt-1 break-words text-sm text-slate-300">
              {downloadError}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              You can retry using the report's
              download button.
            </p>

          </div>

          <button
            type="button"
            aria-label="Dismiss download error"
            onClick={() => setDownloadError("")}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
          >

            <X size={18} />

          </button>

        </section>

      )}

      {/* Reports List */}

      {loading ? (

        <section
          role="status"
          className="premium-card flex min-h-72 flex-col items-center justify-center gap-4 p-6"
        >

          <LoaderCircle
            size={42}
            className="text-blue-400 motion-safe:animate-spin"
          />

          <h2 className="font-semibold text-white">
            Loading Reports
          </h2>

          <p className="text-sm text-slate-400">
            Retrieving your saved website audits...
          </p>

        </section>

      ) : error ? (

        <section
          role="alert"
          className="premium-card border-red-500/20 p-6"
        >

          <AlertCircle
            size={30}
            className="text-red-400"
          />

          <h2 className="mt-3 text-lg font-semibold text-red-300">
            Unable to Load Reports
          </h2>

          <p className="mt-2 break-words text-sm text-slate-400">
            {error}
          </p>

          <button
            type="button"
            onClick={refreshReports}
            className="premium-button mt-5 px-5 py-3 text-sm font-semibold"
          >
            Try Again
          </button>

        </section>

      ) : reports.length === 0 ? (

        <section className="premium-card p-8 text-center">

          <FileText
            size={48}
            className="mx-auto text-slate-500"
          />

          <h2 className="mt-4 text-lg font-semibold text-white">
            No Reports Found on This Page
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Try changing your filters, browsing
            another page or completing a website audit.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-700 px-5 py-3 text-sm text-white hover:bg-slate-800"
            >
              Reset Filters
            </button>

            <button
              type="button"
              onClick={() => navigate("/audit")}
              className="premium-button flex items-center gap-2 px-5 py-3 text-sm font-semibold"
            >

              <ScanSearch size={17} />

              New Audit

            </button>

          </div>

        </section>

      ) : (

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">

          {reports.map((report) => {

            const score =
              report.overallScore ?? 0;

            const isDownloading =
              downloadingId === report._id;

            return (

              <article
                key={report._id}
                className="premium-card min-w-0 p-5 transition-all hover:border-blue-400/30 motion-safe:hover:-translate-y-1 sm:p-6"
              >

                {/* Report Header */}

                <div className="flex items-start gap-4">

                  <div className="shrink-0 rounded-2xl border border-blue-400/20 bg-blue-500/10 p-3">

                    <FileText
                      size={28}
                      className="text-blue-400"
                    />

                  </div>

                  <div className="min-w-0 flex-1">

                    <h2 className="break-words text-lg font-semibold text-white">

                      {report.websiteTitle ||
                        report.domain ||
                        "Website Audit"}

                    </h2>

                    <p className="mt-1 break-all text-xs text-slate-400">

                      {report.domain || report.url}

                    </p>

                    <span
                      className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        report.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >

                      {report.status === "completed"
                        ? "Completed"
                        : "Partial"}

                    </span>

                  </div>

                </div>

                {/* Score */}

                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/60 p-4">

                  <div className="flex items-center justify-between gap-3">

                    <p className="text-sm text-slate-400">
                      Overall Audit Score
                    </p>

                    <p className={`text-2xl font-bold ${getScoreColor(score)}`}>

                      {score}

                      <span className="text-sm text-slate-500">
                        /100
                      </span>

                    </p>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Overall audit score"
                    aria-valuenow={score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800"
                  >

                    <div
                      style={{
                        width: `${score}%`,
                      }}
                      className={`h-full rounded-full ${
                        score >= 80
                          ? "bg-emerald-500"
                          : score >= 50
                            ? "bg-amber-500"
                            : "bg-red-500"
                      }`}
                    />

                  </div>

                </div>

                {/* Report Details */}

                <div className="mt-4 grid grid-cols-2 gap-3">

                  <div className="rounded-xl border border-slate-800 p-3">

                    <p className="text-xs text-slate-400">
                      Audit Coverage
                    </p>

                    <p className="mt-2 font-semibold text-white">

                      {typeof report.checkStatistics?.coverage === "number"
                        ? `${report.checkStatistics.coverage}%`
                        : "Unavailable"}

                    </p>

                  </div>

                  <div className="rounded-xl border border-slate-800 p-3">

                    <p className="text-xs text-slate-400">
                      Recommendations
                    </p>

                    <p className="mt-2 font-semibold text-white">

                      {report.totalRecommendations ?? "—"}

                    </p>

                  </div>

                </div>

                <p className="mt-4 text-xs text-slate-500">

                  Audit Date:{" "}

                  {new Date(
                    report.createdAt
                  ).toLocaleString("en-GB")}

                </p>

                {/* Report Actions */}

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/history/${report._id}`
                      )
                    }
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800"
                  >

                    <Eye size={17} />

                    View Report

                  </button>

                  <button
                    type="button"
                    disabled={downloadingId !== null}
                    onClick={() =>
                      void handleDownload(report._id)
                    }
                    className="premium-button flex min-h-11 items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                  >

                    {isDownloading ? (

                      <>

                        <LoaderCircle
                          size={17}
                          className="motion-safe:animate-spin"
                        />

                        Generating...

                      </>

                    ) : (

                      <>

                        <Download size={17} />

                        Download PDF

                      </>

                    )}

                  </button>

                </div>

              </article>

            );
          })}

        </section>

      )}

      {/* Pagination */}

      {!loading && !error && (

        <section className="premium-card flex flex-wrap items-center justify-between gap-4 p-4">

          <p className="text-sm text-slate-400">

            Page{" "}

            <span className="font-semibold text-white">
              {page}
            </span>

          </p>

          <div className="flex items-center gap-3">

            <button
              type="button"
              disabled={page <= 1}
              onClick={() =>
                setPage((previous) =>
                  Math.max(1, previous - 1)
                )
              }
              className="flex min-h-11 items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >

              <ChevronLeft size={18} />

              Previous

            </button>

            <button
              type="button"
              disabled={!hasNextPage}
              onClick={() =>
                setPage((previous) => previous + 1)
              }
              className="flex min-h-11 items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >

              Next

              <ChevronRight size={18} />

            </button>

          </div>

        </section>

      )}

    </div>
  );
}

export default Reports;