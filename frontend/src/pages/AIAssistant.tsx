import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Bot,
  Sparkles,
  Globe,
  BrainCircuit,
  Database,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Target,
  Activity,
  Clock,
  ListChecks,
  TrendingUp,
  Workflow,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import { Link } from "react-router-dom";

import AIOrb from "../components/AIOrb";
import AIRecommendations from "../components/AIRecommendations";
import AIInsights from "../components/AIInsights";
import AIStrategyPanel from "../components/AIStrategyPanel";
import useAI from "../hooks/useAI";
import auditApi from "../api/auditApi";

import type {
  AuditHistoryItem,
} from "../types/audit";

import type {
  AIAssistantTab,
} from "../types/ai";

// ==========================================
// Configuration
// ==========================================

const PAGE_SIZE = 10;

const tabs = [
  {
    id: "overview",
    label: "Overview",
    icon: Activity,
  },
  {
    id: "recommendations",
    label: "Recommendations",
    icon: ListChecks,
  },
  {
    id: "insights",
    label: "Intelligent Insights",
    icon: TrendingUp,
  },
  {
    id: "strategy",
    label: "Optimization Roadmap",
    icon: Workflow,
  },
] as const;

// ==========================================
// Date Formatter
// ==========================================

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString();
}

// ==========================================
// Score Color
// ==========================================

function getScoreColor(score: number | null) {
  if (score === null) return "text-slate-400";
  if (score >= 85) return "text-emerald-400";
  if (score >= 70) return "text-blue-400";
  if (score >= 50) return "text-amber-400";

  return "text-red-400";
}

// ==========================================
// Main AI Assistant
// ==========================================

function AIAssistant() {
  const ai = useAI();

  const reduceMotion = useReducedMotion();

  const [audits, setAudits] =
    useState<AuditHistoryItem[]>([]);

  const [selectedAudit, setSelectedAudit] =
    useState<AuditHistoryItem | null>(null);

  const [auditsLoading, setAuditsLoading] =
    useState(true);

  const [auditsError, setAuditsError] =
    useState("");

  const [page, setPage] = useState(1);

  const [hasNextPage, setHasNextPage] =
    useState(false);

  const [reloadKey, setReloadKey] =
    useState(0);

  const [activeTab, setActiveTab] =
    useState<AIAssistantTab>("overview");

  // ========================================
  // Load Saved Audits
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadAudits() {
      setAuditsLoading(true);
      setAuditsError("");
      setAudits([]);

      try {
        const response = await auditApi.getAudits(
          {
            page,
            limit: PAGE_SIZE,
            status: "all",
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        const items = response.audits;

        setAudits(
          items.filter(
            (audit) =>
              (
                audit.status === "completed" ||
                audit.status === "partial"
              ) &&
              typeof audit.overallScore === "number"
          )
        );

        setHasNextPage(
          items.length === PAGE_SIZE
        );

      } catch (error) {
        if (controller.signal.aborted) return;

        setAuditsError(
          auditApi.getAuditErrorMessage(error)
        );

        setHasNextPage(false);

      } finally {
        if (!controller.signal.aborted) {
          setAuditsLoading(false);
        }
      }
    }

    void loadAudits();

    return () => controller.abort();

  }, [page, reloadKey]);

  // ========================================
  // Select Audit
  // ========================================

  const handleSelectAudit = useCallback(
    (audit: AuditHistoryItem) => {
      setSelectedAudit(audit);
      setActiveTab("overview");

      void ai.selectAudit(audit._id);
    },
    [ai.selectAudit]
  );

  // ========================================
  // Generate Analysis
  // ========================================

  const handleGenerate = async () => {
    const success = await ai.generateAnalysis();

    if (success) {
      setActiveTab("overview");
    }
  };

  const analysis = ai.analysis;
  const insights = ai.insights;
  const strategy = ai.strategy;

  // ========================================
  // Render
  // ========================================

  return (
    <div className="min-w-0 space-y-6 pb-8">

      {/* ====================================
          Premium Hero Section
      ==================================== */}

      <motion.section
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 15 }
        }
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#0b1427] via-[#0b1b38] to-[#050b19] p-5 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-600/10 blur-3xl" />

        <div className="relative grid items-center gap-6 lg:grid-cols-[1.5fr_1fr]">

          <div>

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
              <Sparkles size={15} />
              AUDITAI INTELLIGENCE
            </div>

            <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl xl:text-5xl">
              Transform insights
              <span className="mt-1 block bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                into action.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Analyze your website audit results,
              discover improvement opportunities,
              and build an intelligent optimization
              roadmap with AuditAI.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">

              <span className="inline-flex items-center gap-2 rounded-xl border border-[#243554] bg-[#0b1427] px-3 py-2 text-xs text-slate-300">
                <BrainCircuit
                  size={15}
                  className="text-blue-400"
                />
                Intelligent Analysis
              </span>

              <span className="inline-flex items-center gap-2 rounded-xl border border-[#243554] bg-[#0b1427] px-3 py-2 text-xs text-slate-300">
                <ShieldCheck
                  size={15}
                  className="text-emerald-400"
                />
                Evidence-Based
              </span>

              <span className="inline-flex items-center gap-2 rounded-xl border border-[#243554] bg-[#0b1427] px-3 py-2 text-xs text-slate-300">
                <Database
                  size={15}
                  className="text-cyan-400"
                />
                Smart Cache
              </span>

            </div>

          </div>

          <AIOrb
            size={290}
            isGenerating={ai.isGenerating}
          />

        </div>
      </motion.section>

      {/* ====================================
          AI Provider Status
      ==================================== */}

      <section className="premium-card p-4 sm:p-5">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex min-w-0 items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <Bot size={25} />
            </div>

            <div className="min-w-0">

              <h2 className="font-semibold text-white">
                AI Engine Status
              </h2>

              <p className="break-all text-xs text-slate-400">
                {ai.providerStatus?.provider.model ||
                  "Local optimization engine"}
              </p>

            </div>

          </div>

          <div className="flex flex-wrap items-center gap-3">

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                ai.providerLoading
                  ? "bg-slate-500/10 text-slate-300"
                  : ai.isAIConfigured
                    ? "bg-emerald-500/10 text-emerald-400"
                    : ai.isFallbackEnabled
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-red-500/10 text-red-400"
              }`}
            >
              {ai.providerLoading
                ? "Checking..."
                : ai.isAIConfigured
                  ? "AI Configured"
                  : ai.isFallbackEnabled
                    ? "Rule-Based Mode"
                    : "Unavailable"}
            </span>

            <button
              type="button"
              aria-label="Refresh AI provider status"
              disabled={ai.providerLoading}
              onClick={() =>
                void ai.loadProviderStatus()
              }
              className="rounded-xl border border-[#243554] p-3 text-slate-300 transition hover:bg-blue-500/10 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={
                  ai.providerLoading
                    ? "animate-spin"
                    : ""
                }
              />
            </button>

          </div>

        </div>

        {ai.providerError && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-400"
          >
            {ai.providerError}
          </p>
        )}

      </section>

      {/* ====================================
          Website Audit Selection
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <div className="mb-5 flex items-center gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <Globe size={23} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-white">
              Select Website Audit
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Choose a completed or partially evaluated audit.
            </p>
          </div>

        </div>

        {auditsLoading ? (

          <div
            role="status"
            className="flex items-center justify-center gap-3 py-12 text-blue-400"
          >
            <Loader2
              size={22}
              className="animate-spin"
            />
            Loading website audits...
          </div>

        ) : auditsError ? (

          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">

            <p role="alert" className="text-red-400">
              {auditsError}
            </p>

            <button
              type="button"
              onClick={() =>
                setReloadKey((value) => value + 1)
              }
              className="mt-3 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-300"
            >
              Try Again
            </button>

          </div>

        ) : audits.length === 0 ? (

          <div className="rounded-xl border border-dashed border-[#243554] py-10 text-center">

            <Globe
              size={36}
              className="mx-auto mb-3 text-slate-500"
            />

            <p className="text-slate-300">
              No evaluated audits on this page.
            </p>

            <Link
              to="/audit"
              className="mt-4 inline-flex rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Start Website Audit
            </Link>

          </div>

        ) : (

          <div className="grid gap-3 md:grid-cols-2">

            {audits.map((audit) => {

              const isSelected =
                selectedAudit?._id === audit._id;

              return (
                <button
                  key={audit._id}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={ai.isGenerating}
                  onClick={() =>
                    handleSelectAudit(audit)
                  }
                  className={`min-w-0 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? "border-blue-400 bg-blue-500/10 shadow-[0_0_20px_rgba(37,99,235,0.12)]"
                      : "border-[#243554] bg-[#0b1427] hover:border-blue-500/50"
                  }`}
                >

                  <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                      <Globe size={20} />
                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="truncate font-semibold text-white">
                        {audit.domain}
                      </p>

                      <p className="mt-1 truncate text-xs text-slate-400">
                        {audit.websiteTitle ||
                          audit.url}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {formatDate(audit.createdAt)}
                      </p>

                    </div>

                    {isSelected && (
                      <CheckCircle2
                        size={20}
                        className="shrink-0 text-blue-400"
                      />
                    )}

                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                    <span
                      className={`text-lg font-bold ${getScoreColor(
                        audit.overallScore
                      )}`}
                    >
                      {audit.overallScore ?? "N/A"}
                      <span className="text-xs font-normal text-slate-400">
                        /100
                      </span>
                    </span>

                    <span className="rounded-full bg-slate-500/10 px-3 py-1 text-xs capitalize text-slate-300">
                      {audit.status}
                    </span>

                  </div>

                </button>
              );
            })}

          </div>

        )}

        {/* Pagination */}

        {!auditsError && (
          <div className="mt-5 flex items-center justify-between gap-3">

            <button
              type="button"
              disabled={
                page === 1 ||
                auditsLoading ||
                ai.isGenerating
              }
              onClick={() =>
                setPage((value) =>
                  Math.max(1, value - 1)
                )
              }
              className="flex items-center gap-1 rounded-xl border border-[#243554] px-3 py-2 text-sm text-slate-300 disabled:opacity-40"
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            <span className="text-sm text-slate-400">
              Page {page}
            </span>

            <button
              type="button"
              disabled={
                !hasNextPage ||
                auditsLoading ||
                ai.isGenerating
              }
              onClick={() =>
                setPage((value) => value + 1)
              }
              className="flex items-center gap-1 rounded-xl border border-[#243554] px-3 py-2 text-sm text-slate-300 disabled:opacity-40"
            >
              Next
              <ChevronRight size={18} />
            </button>

          </div>
        )}

      </section>

      {/* ====================================
          Selected Audit Actions
      ==================================== */}

      {selectedAudit && (

        <section className="premium-card p-5 sm:p-6">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div className="min-w-0">

              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Selected Website
              </p>

              <h2 className="mt-2 break-all text-xl font-bold text-white">
                {selectedAudit.domain}
              </h2>

              <Link
                to={`/history/${selectedAudit._id}`}
                className="mt-2 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
              >
                View Original Audit
                <ExternalLink size={14} />
              </Link>

            </div>

            <div className="flex w-full flex-wrap gap-3 sm:w-auto">

              <button
                type="button"
                disabled={
                  !ai.canGenerate ||
                  (
                    ai.hasAnalysis &&
                    !ai.isCacheExpired
                  )
                }
                onClick={() =>
                  void handleGenerate()
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
              >
                {ai.isGenerating ? (
                  <Loader2
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <Sparkles size={19} />
                )}

                {ai.isGenerating
                  ? "Generating..."
                  : "Generate AI Analysis"}
              </button>

              <button
                type="button"
                disabled={ai.isBusy}
                onClick={() =>
                  void ai.refreshAnalysis()
                }
                className="flex items-center justify-center gap-2 rounded-xl border border-[#243554] px-4 py-3 text-sm text-slate-300 hover:bg-blue-500/10 disabled:opacity-40"
              >
                <RefreshCw size={17} />
                Check Saved Analysis
              </button>

            </div>

          </div>

          {ai.status === "idle" && (
            <p className="mt-4 text-sm text-slate-400">
              No saved AI analysis is currently loaded.
              Generate an analysis to get started.
            </p>
          )}

          {!ai.isAIAvailable &&
            !ai.providerLoading && (
              <p className="mt-4 text-sm text-amber-400">
                AI generation is currently unavailable.
                Saved results may still be accessible.
              </p>
            )}

        </section>

      )}

      {/* ====================================
          Loading and Generation
      ==================================== */}

      {ai.isBusy && (

        <section
          role="status"
          className="premium-card p-8 text-center"
        >

          <AIOrb
            size={210}
            isGenerating={ai.isGenerating}
          />

          <h2 className="mt-4 text-xl font-bold text-white">
            {ai.isGenerating
              ? "Generating Intelligent Analysis"
              : "Loading Saved Analysis"}
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
            {ai.isGenerating
              ? "AuditAI is processing verified audit findings and preparing recommendations."
              : "Retrieving your existing analysis from the database."}
          </p>

          <div className="mx-auto mt-6 h-1.5 max-w-xs overflow-hidden rounded-full bg-slate-800">

            <motion.div
              className="h-full w-1/3 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
              animate={
                reduceMotion
                  ? { x: 0 }
                  : { x: ["-100%", "300%"] }
              }
              transition={{
                duration: 1.5,
                repeat: reduceMotion
                  ? 0
                  : Infinity,
                ease: "linear",
              }}
            />

          </div>

          <button
            type="button"
            onClick={ai.cancelRequest}
            className="mt-6 rounded-xl border border-[#243554] px-4 py-2 text-sm text-slate-300"
          >
            Stop Waiting
          </button>

          {ai.isGenerating && (
            <p className="mt-2 text-xs text-slate-500">
              Server processing may continue after
              you stop waiting.
            </p>
          )}

        </section>

      )}

      {/* ====================================
          Error Message
      ==================================== */}

      {ai.error && (

        <section
          role="alert"
          className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5"
        >

          <div className="flex items-start gap-3">

            <AlertCircle
              size={22}
              className="shrink-0 text-red-400"
            />

            <div>

              <h3 className="font-semibold text-red-300">
                Unable to Complete Request
              </h3>

              <p className="mt-1 text-sm text-slate-300">
                {ai.error}
              </p>

              <button
                type="button"
                onClick={() =>
                  void ai.refreshAnalysis()
                }
                className="mt-3 rounded-lg border border-red-500/20 px-4 py-2 text-sm text-red-300"
              >
                Check Saved Analysis
              </button>

            </div>

          </div>

        </section>

      )}

      {/* ====================================
          AI Analysis Results
      ==================================== */}

      {analysis &&
        insights &&
        strategy &&
        !ai.isBusy && (

        <div className="space-y-6">

          {/* Source and Cache Information */}

          <section className="premium-card p-5">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
                  <CheckCircle2 size={24} />
                </div>

                <div>

                  <h2 className="font-bold text-white">
                    Analysis Ready
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    Generated: {formatDate(ai.generatedAt)}
                  </p>

                </div>

              </div>

              <div className="flex flex-wrap gap-2">

                <span className="rounded-full bg-blue-500/10 px-3 py-2 text-xs text-blue-300">
                  {analysis.source === "generative_ai"
                    ? "Gemini Enhanced"
                    : "Rule-Based Analysis"}
                </span>

                {ai.data?.cached && (
                  <span className="rounded-full bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    Cached Result
                  </span>
                )}

              </div>

            </div>

            <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
              <Clock size={14} />
              Cache expires: {formatDate(ai.expiresAt)}
            </p>

            {analysis.fallbackUsed && (
              <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-300">
                Generative AI was unavailable.
                Recommendations are based on verified
                audit findings and local rules.
              </div>
            )}

          </section>

          {/* Statistics */}

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

            {[
              {
                title: "Audit Score",
                value: `${analysis.overallScore}/100`,
                icon: Activity,
                color: "text-blue-400",
              },
              {
                title: "Recommendations",
                value: analysis.totalRecommendations,
                icon: ListChecks,
                color: "text-cyan-400",
              },
              {
                title: "AI Enhanced",
                value:
                  analysis.recommendationStats.aiEnhanced,
                icon: Sparkles,
                color: "text-violet-400",
              },
              {
                title: "Optimization Tasks",
                value: strategy.statistics.totalTasks,
                icon: Target,
                color: "text-emerald-400",
              },
            ].map((item) => (

              <div
                key={item.title}
                className="premium-card min-w-0 p-4 sm:p-5"
              >

                <item.icon
                  size={24}
                  className={item.color}
                />

                <p className="mt-4 text-2xl font-bold text-white sm:text-3xl">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                  {item.title}
                </p>

              </div>

            ))}

          </div>

          {/* Navigation Tabs */}

          <div
            role="group"
            aria-label="Analysis sections"
            className="flex flex-wrap gap-2 rounded-2xl border border-[#243554] bg-[#0b1427] p-2"
          >

            {tabs.map((tab) => (

              <button
                key={tab.id}
                type="button"
                aria-pressed={activeTab === tab.id}
                onClick={() =>
                  setActiveTab(tab.id)
                }
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-medium transition sm:text-sm ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-blue-500/10 hover:text-white"
                }`}
              >
                <tab.icon size={17} />
                {tab.label}
              </button>

            ))}

          </div>

          {/* Overview Tab */}

          {activeTab === "overview" && (

            <div className="space-y-5">

              <section className="premium-card p-5 sm:p-6">

                <div className="mb-4 flex items-center gap-3">

                  <BrainCircuit
                    size={24}
                    className="text-blue-400"
                  />

                  <h2 className="text-xl font-bold text-white">
                    Executive Summary
                  </h2>

                </div>

                <p className="leading-relaxed text-slate-300">
                  {analysis.executiveSummary}
                </p>

              </section>

              {/* Category Scores */}

              <section className="premium-card p-5 sm:p-6">

                <h2 className="mb-5 text-xl font-bold text-white">
                  Category Performance
                </h2>

                <div className="grid gap-4 md:grid-cols-2">

                  {analysis.categoryInsights.map(
                    (category) => (

                    <div
                      key={category.category}
                      className="rounded-xl border border-[#243554] bg-[#0b1427] p-4"
                    >

                      <div className="flex items-center justify-between gap-3">

                        <h3 className="font-semibold text-white">
                          {category.label}
                        </h3>

                        <span
                          className={`font-bold ${getScoreColor(
                            category.score
                          )}`}
                        >
                          {category.score ?? "N/A"}
                        </span>

                      </div>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">

                        <motion.div
                          initial={
                            reduceMotion
                              ? false
                              : { width: 0 }
                          }
                          animate={{
                            width: `${category.score ?? 0}%`,
                          }}
                          transition={{
                            duration: reduceMotion
                              ? 0
                              : 0.6,
                          }}
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                        />

                      </div>

                      <p className="mt-3 text-xs text-slate-400">
                        {category.assessment}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {category.detectedIssues} issues
                        {" · "}
                        {category.notTestedChecks} not tested
                      </p>

                    </div>

                  ))}

                </div>

              </section>

              {/* Coverage */}

              <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">

                <div className="flex items-start gap-3">

                  <Info
                    size={23}
                    className="shrink-0 text-amber-400"
                  />

                  <div>

                    <h3 className="font-semibold text-amber-300">
                      Audit Coverage: {analysis.coverage ?? "N/A"}
                      {analysis.coverage !== null && "%"}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {insights.coverageAssessment.description}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      Coverage represents evaluated audit
                      checks, not the percentage of website
                      pages scanned.
                    </p>

                  </div>

                </div>

              </section>

              {/* Limitations */}

              <section className="premium-card p-5">

                <h2 className="font-bold text-white">
                  Analysis Limitations
                </h2>

                <ul className="mt-4 space-y-3">

                  {analysis.limitations.map(
                    (limitation, index) => (

                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm text-slate-400"
                    >
                      <Info
                        size={16}
                        className="mt-0.5 shrink-0 text-blue-400"
                      />

                      {limitation}
                    </li>

                  ))}

                </ul>

              </section>

            </div>

          )}

          {/* Advanced Recommendations */}

          {activeTab === "recommendations" && (
            <AIRecommendations
              key={selectedAudit?._id}
              recommendations={analysis.recommendations}
            />
          )}

          {/* Advanced Intelligent Insights */}

          {activeTab === "insights" && (
            <AIInsights
              key={selectedAudit?._id}
              insights={insights}
            />
          )}

{/* Advanced Optimization Roadmap */}

          {activeTab === "strategy" && (
            <AIStrategyPanel
              key={selectedAudit?._id}
              strategy={strategy}
            />
          )}

        </div>

      )}

    </div>
  );
}

export default AIAssistant;