import { useState } from "react";

import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertTriangle,
  FileSearch,
  ListChecks,
  TrendingUp,
  CheckCircle2,
  Info,
  Lightbulb,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import type {
  AIRecommendation,
} from "../types/ai";

// ==========================================
// Component Props
// ==========================================

interface AIRecommendationCardProps {
  recommendation: AIRecommendation;
}

// ==========================================
// Category Labels
// ==========================================

const categoryLabels = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  mobile: "Mobile Responsiveness",
  security: "Security",
  content: "Content Quality",
};

// ==========================================
// Priority Styles
// ==========================================

const priorityStyles = {
  critical:
    "border-red-500/30 bg-red-500/10 text-red-400",

  high:
    "border-orange-500/30 bg-orange-500/10 text-orange-400",

  medium:
    "border-amber-500/30 bg-amber-500/10 text-amber-400",

  low:
    "border-blue-500/30 bg-blue-500/10 text-blue-400",
};

// ==========================================
// Recommendation Card
// ==========================================

function AIRecommendationCard({
  recommendation,
}: AIRecommendationCardProps) {

  const [expanded, setExpanded] = useState(false);

  const reduceMotion = useReducedMotion();

  const advice = recommendation.aiAdvice;

  const hasAIAdvice =
    recommendation.aiEnhanced &&
    advice !== null;

  return (
    <motion.article
      layout={!reduceMotion}
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 8 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="overflow-hidden rounded-2xl border border-[#243554] bg-[#0b1427] transition-colors hover:border-blue-500/40"
    >

      {/* ====================================
          Recommendation Header
      ==================================== */}

      <div className="p-4 sm:p-5">

        <div className="flex items-start gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">

            <Lightbulb size={23} />

          </div>

          <div className="min-w-0 flex-1">

            <h3 className="break-words text-base font-semibold text-white sm:text-lg">

              {recommendation.title}

            </h3>

            <p className="mt-1 text-xs text-slate-400">

              {categoryLabels[
                recommendation.category
              ]}

              {" · "}

              Evidence {recommendation.evidenceId}

            </p>

            {/* Status Labels */}

            <div className="mt-3 flex flex-wrap gap-2">

              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                  priorityStyles[
                    recommendation.priority
                  ]
                }`}
              >

                {recommendation.priority} priority

              </span>

              {hasAIAdvice && (

                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs text-blue-300">

                  <Sparkles size={13} />

                  AI Enhanced

                </span>

              )}

            </div>

          </div>

        </div>

        {/* ==================================
            Original Recommendation
        ================================== */}

        <div className="mt-5 rounded-xl border border-[#243554] bg-[#050b19]/60 p-4">

          <h4 className="flex items-center gap-2 text-sm font-semibold text-blue-300">

            <ShieldCheck size={17} />

            Recommended Solution

          </h4>

          <p className="mt-2 break-words text-sm leading-relaxed text-slate-300">

            {recommendation.description}

          </p>

        </div>

        {/* Expand Button */}

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() =>
            setExpanded((previous) => !previous)
          }
          className="mt-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[#243554] px-4 py-3 text-sm font-medium text-blue-300 transition hover:bg-blue-500/10"
        >

          <span className="flex items-center gap-2">

            {hasAIAdvice ? (
              <Sparkles size={17} />
            ) : (
              <FileSearch size={17} />
            )}

            {expanded
              ? "Hide Detailed Analysis"
              : hasAIAdvice
                ? "View Detailed AI Advice"
                : "View Audit Evidence"}

          </span>

          {expanded ? (
            <ChevronUp size={18} />
          ) : (
            <ChevronDown size={18} />
          )}

        </button>

      </div>

      {/* ====================================
          Expandable Content
      ==================================== */}

      <AnimatePresence initial={false}>

        {expanded && (

          <motion.div
            initial={{
              height: reduceMotion ? "auto" : 0,
              opacity: reduceMotion ? 1 : 0,
            }}
            animate={{
              height: "auto",
              opacity: 1,
            }}
            exit={{
              height: reduceMotion ? "auto" : 0,
              opacity: 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.3,
            }}
            className="overflow-hidden"
          >

            <div className="space-y-4 border-t border-[#243554] p-4 sm:p-5">

              {/* ==============================
                  Original Audit Evidence
              ============================== */}

              <section className="rounded-xl border border-[#243554] bg-[#050b19]/50 p-4">

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <h4 className="flex items-center gap-2 text-sm font-semibold text-white">

                    <FileSearch
                      size={18}
                      className="text-blue-400"
                    />

                    Original Audit Evidence

                  </h4>

                  <span
                    className={`rounded-full px-3 py-1 text-xs capitalize ${
                      recommendation.evidenceStatus ===
                      "failed"
                        ? "bg-red-500/10 text-red-400"
                        : "bg-amber-500/10 text-amber-400"
                    }`}
                  >

                    {recommendation.evidenceStatus}

                  </span>

                </div>

                <p className="mt-3 break-words text-sm leading-relaxed text-slate-300">

                  {recommendation.evidence ||
                    "No additional evidence text available."}

                </p>

              </section>

              {/* ==============================
                  Gemini AI Advice
              ============================== */}

              {hasAIAdvice && advice ? (

                <>

                  <section className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-[#0b1427] p-4 sm:p-5">

                    <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-blue-500/10 blur-3xl" />

                    <div className="relative">

                      <h4 className="flex items-center gap-2 font-semibold text-blue-300">

                        <Sparkles size={20} />

                        Supplementary Gemini Advice

                      </h4>

                      <p className="mt-4 break-words font-semibold text-white">

                        {advice.title}

                      </p>

                      <p className="mt-3 break-words text-sm leading-relaxed text-slate-300">

                        {advice.explanation}

                      </p>

                      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-400">

                        <Info
                          size={15}
                          className="mt-0.5 shrink-0"
                        />

                        AI advice is category-level
                        guidance and requires human
                        verification.

                      </p>

                    </div>

                  </section>

                  {/* ==========================
                      Action Steps
                  ========================== */}

                  <section className="rounded-xl border border-[#243554] p-4">

                    <h4 className="flex items-center gap-2 font-semibold text-white">

                      <ListChecks
                        size={20}
                        className="text-blue-400"
                      />

                      Step-by-Step Action Plan

                    </h4>

                    <ol className="mt-4 space-y-3">

                      {advice.actionSteps.map(
                        (step, index) => (

                          <li
                            key={index}
                            className="flex items-start gap-3 rounded-xl bg-[#050b19]/60 p-3"
                          >

                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-sm font-bold text-blue-400">

                              {index + 1}

                            </span>

                            <p className="min-w-0 break-words text-sm leading-relaxed text-slate-300">

                              {step}

                            </p>

                          </li>

                        )
                      )}

                    </ol>

                  </section>

                  {/* ==========================
                      Expected Benefits
                  ========================== */}

                  <section className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

                    <h4 className="flex items-center gap-2 font-semibold text-emerald-400">

                      <TrendingUp size={20} />

                      Potential Benefits

                    </h4>

                    <p className="mt-3 break-words text-sm leading-relaxed text-slate-300">

                      {advice.expectedBenefit}

                    </p>

                    <p className="mt-3 text-xs text-slate-400">

                      Actual improvements depend on
                      implementation and testing.

                    </p>

                  </section>

                  {/* ==========================
                      Verification
                  ========================== */}

                  <section className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">

                    <h4 className="flex items-center gap-2 font-semibold text-cyan-400">

                      <CheckCircle2 size={20} />

                      Verification Instructions

                    </h4>

                    <p className="mt-3 break-words text-sm leading-relaxed text-slate-300">

                      {advice.verification}

                    </p>

                  </section>

                </>

              ) : (

                <section className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

                  <h4 className="flex items-center gap-2 font-semibold text-blue-300">

                    <ShieldCheck size={20} />

                    Evidence-Based Recommendation

                  </h4>

                  <p className="mt-2 text-sm leading-relaxed text-slate-300">

                    This recommendation is based on
                    an evaluated audit check. No
                    supplementary generative AI advice
                    is available for this finding.

                  </p>

                  <p className="mt-3 text-sm text-slate-400">

                    Implement the recommended solution
                    and repeat the relevant audit check
                    to verify the improvement.

                  </p>

                </section>

              )}

              {/* ==============================
                  Human Review Notice
              ============================== */}

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

                <AlertTriangle
                  size={19}
                  className="mt-0.5 shrink-0 text-amber-400"
                />

                <p className="text-xs leading-relaxed text-slate-300">

                  Review all proposed changes before
                  implementation. Test changes in a
                  safe environment and verify their
                  impact through a follow-up audit.

                </p>

              </div>

            </div>

          </motion.div>

        )}

      </AnimatePresence>

    </motion.article>
  );
}

export default AIRecommendationCard;