import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { useSearchParams } from "react-router-dom";

import {
  Globe,
  ScanSearch,
  LoaderCircle,
  AlertCircle,
  PlayCircle,
  RotateCcw,
  History,
} from "lucide-react";

import useAudit from "../hooks/useAudit";

import AuditScanner from "../components/AuditScanner";
import AuditResults from "../components/AuditResults";

// ==========================================
// URL Validation
// ==========================================

function normalizeWebsiteUrl(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    throw new Error("Please enter a website URL.");
  }

  if (trimmed.length > 2048) {
    throw new Error("Website URL is too long.");
  }

  if (/[\s\\]/.test(trimmed)) {
    throw new Error(
      "Please enter a valid website URL."
    );
  }

  const normalized =
    /^[a-z][a-z\d+.-]*:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

  let parsed: URL;

  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error(
      "Please enter a valid website URL."
    );
  }

  if (
    parsed.protocol !== "http:" &&
    parsed.protocol !== "https:"
  ) {
    throw new Error(
      "Only HTTP and HTTPS websites are supported."
    );
  }

  if (
    parsed.username ||
    parsed.password ||
    parsed.port
  ) {
    throw new Error(
      "Website credentials and non-standard ports are not supported."
    );
  }

  if (!parsed.hostname.includes(".")) {
    throw new Error(
      "Please enter a valid public website domain."
    );
  }

  parsed.hash = "";

  return parsed.href;
}

// ==========================================
// Audit ID Validation
// ==========================================

function isValidAuditId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

// ==========================================
// New Audit Page
// ==========================================

function NewAudit() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const requestedAuditId =
    searchParams.get("auditId") || "";

  const [url, setUrl] = useState(
    searchParams.get("url") || ""
  );

  const [validationError, setValidationError] =
    useState("");

  const [initialAuditId, setInitialAuditId] =
    useState(requestedAuditId);

  const {
    auditId,
    audit,
    auditProgress,
    status,
    progress,
    currentStep,
    loading,
    isScanning,
    error,
    startAudit,
    resumeAudit,
    resetAudit,
  } = useAudit();

  const isBusy = loading || isScanning;

  const waitingForResume =
    Boolean(initialAuditId) &&
    isValidAuditId(initialAuditId) &&
    auditId !== initialAuditId &&
    !error;

  const isPageBusy =
    isBusy || waitingForResume;

  const displayError =
    validationError || error;

  const currentAuditId =
    auditId || initialAuditId;

  // ========================================
  // Resume Audit After Browser Refresh
  // ========================================

  useEffect(() => {
    if (!initialAuditId) {
      return;
    }

    if (!isValidAuditId(initialAuditId)) {
      setValidationError(
        "Invalid audit ID. Please start a new audit."
      );

      setInitialAuditId("");
      return;
    }

    if (auditId === initialAuditId) {
      setInitialAuditId("");
      return;
    }

    if (isBusy) {
      return;
    }

    const timer = window.setTimeout(() => {
      void resumeAudit(initialAuditId);

      setInitialAuditId("");
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    initialAuditId,
    auditId,
    isBusy,
    resumeAudit,
  ]);

  // ========================================
  // Preserve Current Audit ID In URL
  // ========================================

  useEffect(() => {
    if (!auditId) {
      return;
    }

    if (initialAuditId) {
      return;
    }

    if (requestedAuditId === auditId) {
      return;
    }

    setSearchParams(
      { auditId },
      { replace: true }
    );
  }, [
    auditId,
    initialAuditId,
    requestedAuditId,
    setSearchParams,
  ]);

  // ========================================
  // Restore Completed Website URL
  // ========================================

  useEffect(() => {
    if (audit?.url) {
      setUrl(audit.url);
    }
  }, [audit]);

  // ========================================
  // Restore Domain During Resume
  // ========================================

  useEffect(() => {
    if (auditProgress?.domain) {
      setUrl((previousUrl) =>
        previousUrl ||
        auditProgress.domain
      );
    }
  }, [auditProgress]);

  // ========================================
  // Submit New Website Audit
  // ========================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isPageBusy) {
      return;
    }

    setValidationError("");

    let normalizedUrl: string;

    try {
      normalizedUrl =
        normalizeWebsiteUrl(url);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Please enter a valid website URL."
      );

      return;
    }

    // Clear previous audit session.
    // Existing database reports remain saved.

    setInitialAuditId("");

    resetAudit();

    setSearchParams(
      {},
      { replace: true }
    );

    setUrl(normalizedUrl);

    try {
      await startAudit(normalizedUrl);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Unable to start website audit."
      );
    }
  };

  // ========================================
  // Retry Existing Audit
  // ========================================

  const handleRetry = () => {
    const targetAuditId =
      auditId || requestedAuditId;

    if (
      !targetAuditId ||
      !isValidAuditId(targetAuditId) ||
      isPageBusy
    ) {
      return;
    }

    setValidationError("");

    setInitialAuditId("");

    void resumeAudit(targetAuditId);
  };

  // ========================================
  // Reset And Start Fresh
  // ========================================

  const handleReset = () => {
    if (isPageBusy) {
      return;
    }

    setInitialAuditId("");

    resetAudit();

    setUrl("");

    setValidationError("");

    setSearchParams(
      {},
      { replace: true }
    );
  };

  // ========================================
  // Page Layout
  // ========================================

  return (
    <div className="min-w-0 space-y-6">

      {/* Page Heading */}

      <div>

        <h1 className="text-3xl font-bold text-white">
          New Website Audit
        </h1>

        <p className="mt-2 text-sm text-slate-300">
          Analyze your website and discover opportunities
          to improve its quality, performance and security.
        </p>

      </div>

      {/* Audit Form */}

      <section className="rounded-xl border border-slate-200 bg-white p-5 text-black shadow-sm sm:p-6">

        <form
          onSubmit={handleSubmit}
          noValidate
        >

          <label
            htmlFor="website-url"
            className="mb-3 block font-semibold text-black"
          >
            Website URL
          </label>

          <div className="flex items-center gap-3 rounded-lg border border-slate-300 bg-white px-4 transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">

            <Globe
              size={20}
              className="shrink-0 text-[#071B49]"
            />

            <input
              id="website-url"
              type="text"
              inputMode="url"
              autoComplete="url"
              maxLength={2048}
              value={url}
              disabled={isPageBusy}
              onChange={(event) => {
                setUrl(event.target.value);
                setValidationError("");
              }}
              placeholder="https://example.com"
              className="min-w-0 w-full bg-transparent py-4 text-black caret-black outline-none placeholder:text-slate-400 disabled:opacity-60"
            />

          </div>

          {/* Audit Action Buttons */}

          <div className="mt-5 flex flex-wrap gap-3">

            <button
              type="submit"
              disabled={
                isPageBusy ||
                !url.trim()
              }
              className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {isPageBusy ? (

                <LoaderCircle
                  size={20}
                  className="motion-safe:animate-spin"
                />

              ) : (

                <ScanSearch size={20} />

              )}

              {waitingForResume
                ? "Resuming Audit..."
                : loading
                  ? "Starting Audit..."
                  : isScanning
                    ? "Analyzing Website..."
                    : "Run Website Audit"}

            </button>

            {(url || currentAuditId) && (

              <button
                type="button"
                onClick={handleReset}
                disabled={isPageBusy}
                className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >

                <RotateCcw size={18} />

                Clear

              </button>

            )}

          </div>

          <p className="mt-4 text-sm text-slate-700">
            Analyze SEO, performance, accessibility,
            mobile compatibility, security and content
            quality.
          </p>

          {!isPageBusy && audit && (

            <p className="mt-3 text-sm font-medium text-blue-700">
              You can enter another website URL
              above to start a new audit.
            </p>

          )}

        </form>

      </section>

      {/* Existing Audit Information */}

      {currentAuditId && (

        <section className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-4 sm:p-5">

          <div className="flex min-w-0 items-start gap-3">

            <div className="shrink-0 rounded-xl bg-blue-500/15 p-3">

              {isPageBusy ? (

                <PlayCircle
                  size={24}
                  className="text-blue-400"
                />

              ) : (

                <History
                  size={24}
                  className="text-blue-400"
                />

              )}

            </div>

            <div className="min-w-0">

              <h2 className="font-semibold text-blue-300">

                {isPageBusy
                  ? "Website Audit In Progress"
                  : audit
                    ? "Saved Audit Report"
                    : "Existing Audit Session"}

              </h2>

              <p className="mt-1 text-sm leading-relaxed text-slate-300">

                {isPageBusy
                  ? "Your existing audit progress is being retrieved."
                  : audit
                    ? "Your report is saved in audit history. Enter another URL to start a new audit."
                    : "You can retry loading this audit or start a new one."}

              </p>

              <p className="mt-2 break-all text-xs text-slate-400">
                Audit ID: {currentAuditId}
              </p>

            </div>

          </div>

        </section>

      )}

      {/* Error Message */}

      {displayError && (

        <section
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-5"
        >

          <AlertCircle
            size={22}
            className="shrink-0 text-red-400"
          />

          <div className="min-w-0 flex-1">

            <h3 className="font-semibold text-red-400">
              Audit Error
            </h3>

            <p className="mt-1 break-words text-sm text-red-200">
              {displayError}
            </p>

            <div className="mt-3 flex flex-wrap gap-3">

              {(auditId || requestedAuditId) &&
                isValidAuditId(
                  auditId ||
                  requestedAuditId
                ) &&
                !isPageBusy &&
                status !== "failed" &&
                status !== "cancelled" &&
                !audit && (

                  <button
                    type="button"
                    onClick={handleRetry}
                    className="flex min-h-11 items-center gap-2 rounded-lg bg-red-500/15 px-4 py-2 text-sm font-medium text-red-200 hover:bg-red-500/25"
                  >

                    <RotateCcw size={16} />

                    Retry Loading Audit

                  </button>

                )}

              {!isPageBusy && (

                <button
                  type="button"
                  onClick={handleReset}
                  className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-600 bg-slate-800/60 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >

                  <ScanSearch size={16} />

                  Start New Audit

                </button>

              )}

            </div>

          </div>

        </section>

      )}

      {/* Live Audit Scanner */}

      {isPageBusy && (

        <AuditScanner
          progress={progress}
          status={
            currentStep ||
            (waitingForResume
              ? "Retrieving existing audit progress..."
              : "Preparing website analysis...")
          }
        />

      )}

      {/* Reusable Audit Results */}

      {audit && !isPageBusy && (

        <AuditResults
          key={audit._id}
          audit={audit}
          onNewAudit={handleReset}
        />

      )}

    </div>
  );
}

export default NewAudit;