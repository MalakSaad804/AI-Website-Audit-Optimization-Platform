import { useEffect, useState } from "react";

import {
  ArrowLeft,
  FileText,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  ScanSearch,
} from "lucide-react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import auditApi, {
  getAuditErrorMessage,
} from "../api/auditApi";

import AuditResults from "../components/AuditResults";

import type { Audit } from "../types/audit";

// ==========================================
// Saved Audit Report Page
// ==========================================

function AuditReport() {
  const navigate = useNavigate();

  const { auditId } = useParams<{
    auditId: string;
  }>();

  const [audit, setAudit] =
    useState<Audit | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // Fetch Saved Audit Report
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAuditReport() {
      setLoading(true);
      setError("");
      setAudit(null);

      if (!auditId) {
        setError("Audit ID is missing.");
        setLoading(false);
        return;
      }

      if (!/^[a-f\d]{24}$/i.test(auditId)) {
        setError("Invalid audit ID.");
        setLoading(false);
        return;
      }

      try {
        const response =
          await auditApi.getAuditById(
            auditId,
            controller.signal
          );

        if (controller.signal.aborted) {
          return;
        }

        setAudit(response.audit);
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

    void fetchAuditReport();

    return () => controller.abort();
  }, [auditId, refreshKey]);

  // ========================================
  // Actions
  // ========================================

  function refreshReport() {
    setLoading(true);

    setRefreshKey(
      (previous) => previous + 1
    );
  }

  function goBackToHistory() {
    navigate("/history");
  }

  function startNewAudit() {
    navigate("/audit");
  }

  // ========================================
  // Render
  // ========================================

  return (
    <div className="min-w-0 space-y-6">

      {/* Page Header */}

      <section className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <button
            type="button"
            onClick={goBackToHistory}
            className="mb-4 flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-blue-400 transition-colors hover:text-blue-300"
          >

            <ArrowLeft size={18} />

            Back to Audit History

          </button>

          <div className="flex items-center gap-3">

            <div className="shrink-0 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3">

              <FileText
                size={26}
                className="text-blue-400"
              />

            </div>

            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Saved Audit Report
            </h1>

          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Explore the detailed results of your
            previously saved website audit.
          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={refreshReport}
            disabled={loading}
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

            Refresh Report

          </button>

          <button
            type="button"
            onClick={startNewAudit}
            className="premium-button flex min-h-11 items-center gap-2 px-4 py-3 text-sm font-semibold"
          >

            <ScanSearch size={18} />

            New Audit

          </button>

        </div>

      </section>

      {/* Loading State */}

      {loading ? (

        <section
          role="status"
          className="premium-card flex min-h-80 flex-col items-center justify-center gap-4 p-6"
        >

          <LoaderCircle
            size={44}
            className="text-blue-400 motion-safe:animate-spin"
          />

          <h2 className="text-lg font-semibold text-white">
            Loading Saved Report
          </h2>

          <p className="text-center text-sm text-slate-400">
            Retrieving your website audit results...
          </p>

        </section>

      ) : error ? (

        /* Error State */

        <section
          role="alert"
          className="premium-card border-red-500/20 p-6"
        >

          <div className="flex items-start gap-4">

            <div className="shrink-0 rounded-xl bg-red-500/10 p-3">

              <AlertCircle
                size={28}
                className="text-red-400"
              />

            </div>

            <div className="min-w-0">

              <h2 className="text-xl font-bold text-red-300">
                Unable to Load Audit Report
              </h2>

              <p className="mt-2 break-words text-sm leading-relaxed text-slate-300">
                {error}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">

                <button
                  type="button"
                  onClick={refreshReport}
                  className="premium-button px-4 py-3 text-sm font-semibold"
                >
                  Try Again
                </button>

                <button
                  type="button"
                  onClick={goBackToHistory}
                  className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Back to History
                </button>

              </div>

            </div>

          </div>

        </section>

      ) : audit ? (

        <>

          {/* Saved Report Information */}

          <section className="premium-card p-4 sm:p-5">

            <div className="flex items-start gap-3">

              <FileText
                size={22}
                className="shrink-0 text-blue-400"
              />

              <div className="min-w-0">

                <h2 className="font-semibold text-white">
                  Previously Saved Audit
                </h2>

                <p className="mt-1 text-sm leading-relaxed text-slate-400">
                  This report contains results saved
                  during the original website audit.
                  The website has not been scanned again.
                </p>

                <p className="mt-3 text-xs text-slate-400">
                  Audit Date:{" "}
                  {new Date(
                    audit.createdAt
                  ).toLocaleString("en-GB")}
                </p>

              </div>

            </div>

          </section>

          {/* Complete Audit Results */}

          <AuditResults
            key={audit._id}
            audit={audit}
          />

        </>

      ) : (

        /* Report Not Found */

        <section className="premium-card p-8 text-center">

          <FileText
            size={40}
            className="mx-auto text-slate-500"
          />

          <h2 className="mt-4 text-lg font-semibold text-white">
            Audit Report Not Found
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            The requested audit report is unavailable.
          </p>

          <button
            type="button"
            onClick={goBackToHistory}
            className="premium-button mt-5 px-5 py-3 text-sm font-semibold"
          >
            Back to History
          </button>

        </section>

      )}

    </div>
  );
}

export default AuditReport;