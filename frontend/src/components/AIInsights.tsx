import {
  TrendingUp,
  TrendingDown,
  Target,
  Activity,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  BriefcaseBusiness,
  ListChecks,
  CheckCircle2,
  Info,
  ArrowRight,
  SearchCheck,
  BarChart3,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import type {
  AIAssistantData,
} from "../types/ai";

// ==========================================
// Component Props
// ==========================================

interface AIInsightsProps {
  insights: AIAssistantData["insights"];
}

// ==========================================
// Main Component
// ==========================================

function AIInsights({
  insights,
}: AIInsightsProps) {

  const reduceMotion = useReducedMotion();

  const coverage = insights.coverageAssessment;

  const statistics = insights.statistics;

  const summaryCards = [
    {
      title: "Website Strengths",
      value: statistics.totalStrengths,
      icon: TrendingUp,
      color: "text-emerald-400",
      background: "bg-emerald-500/10",
    },
    {
      title: "Weaknesses",
      value: statistics.totalWeaknesses,
      icon: TrendingDown,
      color: "text-orange-400",
      background: "bg-orange-500/10",
    },
    {
      title: "Opportunities",
      value: statistics.totalOpportunities,
      icon: Lightbulb,
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Priority Findings",
      value: statistics.totalPriorityFindings,
      icon: Target,
      color: "text-red-400",
      background: "bg-red-500/10",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* ====================================
          Insights Hero
      ==================================== */}

      <motion.section
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 10 }
        }
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#0b1427] via-[#102345] to-[#050b19] p-5 sm:p-7"
      >

        <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative">

          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300">

            <Activity size={15} />

            INTELLIGENT INSIGHTS

          </div>

          <h2 className="text-2xl font-bold text-white sm:text-3xl">

            Understand Your Website Better

          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">

            Discover website strengths, improvement
            opportunities and potential business
            impacts based on evaluated audit evidence.

          </p>

          <div className="mt-4 inline-flex items-center gap-2 text-xs text-emerald-400">

            <ShieldCheck size={17} />

            Evidence-Based Rule Engine

          </div>

        </div>

      </motion.section>

      {/* ====================================
          Summary Statistics
      ==================================== */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        {summaryCards.map((item) => (

          <motion.div
            key={item.title}
            whileHover={
              reduceMotion
                ? undefined
                : { y: -4 }
            }
            className="premium-card min-w-0 p-4 sm:p-5"
          >

            <div
              className={`inline-flex rounded-xl p-3 ${item.background} ${item.color}`}
            >

              <item.icon size={23} />

            </div>

            <p className="mt-4 text-3xl font-bold text-white">

              {item.value}

            </p>

            <p className="mt-2 text-xs text-slate-400 sm:text-sm">

              {item.title}

            </p>

          </motion.div>

        ))}

      </div>

      {/* ====================================
          Audit Coverage
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-3 text-xl font-bold text-white">

          <BarChart3
            size={24}
            className="text-blue-400"
          />

          Audit Coverage Assessment

        </h2>

        <div className="mt-6 grid items-center gap-6 lg:grid-cols-[180px_1fr]">

          <div className="relative mx-auto flex h-40 w-40 items-center justify-center">

            <svg
              viewBox="0 0 120 120"
              className="absolute inset-0 h-full w-full -rotate-90"
              aria-hidden="true"
            >

              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#243554"
                strokeWidth="9"
              />

              <motion.circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 50}
                initial={
                  reduceMotion
                    ? false
                    : {
                        strokeDashoffset:
                          2 * Math.PI * 50,
                      }
                }
                animate={{
                  strokeDashoffset:
                    2 *
                    Math.PI *
                    50 *
                    (1 -
                      (coverage.coverage ?? 0) / 100),
                }}
                transition={{
                  duration: reduceMotion ? 0 : 1,
                }}
              />

            </svg>

            <div className="text-center">

              <p className="text-3xl font-bold text-white">

                {coverage.coverage === null
                  ? "N/A"
                  : `${coverage.coverage}%`}

              </p>

              <p className="mt-1 text-xs text-slate-400">

                Evaluated Checks

              </p>

            </div>

          </div>

          <div>

            <p className="text-sm leading-relaxed text-slate-300">

              {coverage.description}

            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">

              {[
                {
                  label: "Total",
                  value: coverage.totalChecks,
                  color: "text-blue-400",
                },
                {
                  label: "Tested",
                  value: coverage.testedChecks,
                  color: "text-emerald-400",
                },
                {
                  label: "Not Tested",
                  value: coverage.notTestedChecks,
                  color: "text-amber-400",
                },
              ].map((item) => (

                <div
                  key={item.label}
                  className="rounded-xl border border-[#243554] bg-[#0b1427] p-3 text-center"
                >

                  <p className={`text-xl font-bold ${item.color}`}>

                    {item.value ?? "N/A"}

                  </p>

                  <p className="mt-1 text-xs text-slate-400">

                    {item.label}

                  </p>

                </div>

              ))}

            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">

              {coverage.limitation}

            </p>

          </div>

        </div>

      </section>

      {/* ====================================
          Strengths and Weaknesses
      ==================================== */}

      <div className="grid gap-5 xl:grid-cols-2">

        {/* Strengths */}

        <section className="premium-card p-5">

          <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-400">

            <TrendingUp size={23} />

            Website Strengths

          </h2>

          <div className="mt-5 space-y-4">

            {insights.strengths.map((item) => (

              <article
                key={item.category}
                className="rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-4"
              >

                <div className="flex items-start justify-between gap-3">

                  <h3 className="font-semibold text-white">

                    {item.title}

                  </h3>

                  <span className="shrink-0 font-bold text-emerald-400">

                    {item.score}/100

                  </span>

                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">

                  {item.description}

                </p>

                {item.requiresVerification && (

                  <p className="mt-3 flex items-start gap-2 text-xs text-amber-400">

                    <Info
                      size={15}
                      className="shrink-0"
                    />

                    Additional verification required.

                  </p>

                )}

              </article>

            ))}

            {insights.strengths.length === 0 && (

              <p className="text-sm text-slate-400">

                No strengths identified by the current
                evaluation rules.

              </p>

            )}

          </div>

        </section>

        {/* Weaknesses */}

        <section className="premium-card p-5">

          <h2 className="flex items-center gap-2 text-lg font-bold text-orange-400">

            <TrendingDown size={23} />

            Website Weaknesses

          </h2>

          <div className="mt-5 space-y-4">

            {insights.weaknesses.map((item) => (

              <article
                key={item.category}
                className="rounded-xl border border-orange-500/15 bg-orange-500/5 p-4"
              >

                <div className="flex items-start justify-between gap-3">

                  <h3 className="font-semibold text-white">

                    {item.title}

                  </h3>

                  <span className="shrink-0 font-bold text-orange-400">

                    {item.score}/100

                  </span>

                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">

                  {item.description}

                </p>

                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">

                  <span>

                    {item.detectedIssues} detected issues

                  </span>

                  <span className="capitalize text-orange-400">

                    {item.priority} priority

                  </span>

                </div>

              </article>

            ))}

            {insights.weaknesses.length === 0 && (

              <div className="rounded-xl border border-[#243554] p-4">

                <CheckCircle2
                  size={25}
                  className="text-emerald-400"
                />

                <p className="mt-3 font-semibold text-white">

                  No Low-Scoring Categories

                </p>

                <p className="mt-2 text-sm leading-relaxed text-slate-400">

                  No categories meet the current weakness
                  threshold. Individual audit issues may
                  still require attention.

                </p>

              </div>

            )}

          </div>

        </section>

      </div>

      {/* ====================================
          Improvement Opportunities
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-2 text-xl font-bold text-white">

          <Lightbulb
            size={24}
            className="text-blue-400"
          />

          Improvement Opportunities

        </h2>

        <p className="mt-2 text-sm text-slate-400">

          Categories ranked by their weighted score gaps.

        </p>

        <div className="mt-6 space-y-4">

          {insights.opportunities.map((item) => (

            <article
              key={item.category}
              className="rounded-2xl border border-[#243554] bg-[#0b1427] p-4"
            >

              <div className="flex items-start gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 font-bold text-blue-400">

                  {item.rank}

                </div>

                <div className="min-w-0 flex-1">

                  <div className="flex flex-wrap items-center justify-between gap-2">

                    <h3 className="font-semibold text-white">

                      {item.label}

                    </h3>

                    <span className="text-sm font-bold text-blue-400">

                      {item.currentScore}/100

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
                        width: `${item.currentScore}%`,
                      }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.7,
                      }}
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                    />

                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">

                    {item.description}

                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">

                    <span className="rounded-lg bg-blue-500/10 px-3 py-2 text-xs text-blue-300">

                      Weighted gap: {item.weightedScoreGap}

                    </span>

                    <span className="rounded-lg bg-slate-500/10 px-3 py-2 text-xs text-slate-300">

                      Weight: {item.categoryWeight}%

                    </span>

                    <span className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-300">

                      {item.detectedIssues} issues

                    </span>

                  </div>

                </div>

              </div>

            </article>

          ))}

          {insights.opportunities.length === 0 && (

            <p className="text-sm text-slate-400">

              No positive weighted score gaps identified.

            </p>

          )}

        </div>

        <p className="mt-5 flex items-start gap-2 text-xs text-slate-400">

          <Info size={16} className="shrink-0" />

          Weighted score gaps are prioritization indicators,
          not guaranteed future score increases.

        </p>

      </section>

      {/* ====================================
          Priority Findings
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-2 text-xl font-bold text-white">

          <AlertTriangle
            size={24}
            className="text-orange-400"
          />

          Priority Findings

        </h2>

        <div className="mt-5 space-y-4">

          {insights.priorityFindings.map((item, index) => (

            <article
              key={`${item.category}-${index}`}
              className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4"
            >

              <div className="flex flex-wrap items-center justify-between gap-2">

                <h3 className="font-semibold text-white">

                  {item.title}

                </h3>

                <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs capitalize text-orange-400">

                  {item.priority}

                </span>

              </div>

              <p className="mt-2 text-xs capitalize text-slate-400">

                {item.category} · {item.evidenceStatus}

              </p>

              <p className="mt-3 break-words text-sm text-slate-300">

                {item.evidence}

              </p>

              <div className="mt-4 rounded-xl bg-[#050b19]/60 p-3">

                <p className="text-xs font-semibold text-blue-400">

                  Recommended Action

                </p>

                <p className="mt-2 text-sm leading-relaxed text-slate-300">

                  {item.recommendedAction}

                </p>

              </div>

            </article>

          ))}

          {insights.priorityFindings.length === 0 && (

            <p className="text-sm text-slate-400">

              No critical or high-priority findings
              were identified by evaluated checks.

            </p>

          )}

        </div>

      </section>

      {/* ====================================
          Business Impact
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-2 text-xl font-bold text-white">

          <BriefcaseBusiness
            size={24}
            className="text-cyan-400"
          />

          Potential Business Impact

        </h2>

        <div className="mt-5 grid gap-4 md:grid-cols-2">

          {insights.businessImpacts.map((item) => (

            <article
              key={item.category}
              className="rounded-xl border border-[#243554] bg-[#0b1427] p-4"
            >

              <BriefcaseBusiness
                size={23}
                className="text-cyan-400"
              />

              <h3 className="mt-3 font-semibold text-white">

                {item.area}

              </h3>

              <p className="mt-1 text-xs text-blue-400">

                {item.label}

              </p>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">

                {item.potentialImpact}

              </p>

              <p className="mt-4 text-xs text-slate-400">

                {item.detectedIssues} detected issues

              </p>

            </article>

          ))}

          {insights.businessImpacts.length === 0 && (

            <p className="text-sm text-slate-400">

              No potential business impacts identified
              by current evaluation rules.

            </p>

          )}

        </div>

        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-relaxed text-slate-300">

          Business impacts are potential consequences,
          not measured revenue losses or guaranteed
          business outcomes.

        </div>

      </section>

      {/* ====================================
          Verification Requirements
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-2 text-xl font-bold text-white">

          <SearchCheck
            size={24}
            className="text-amber-400"
          />

          Verification Requirements

        </h2>

        <div className="mt-5 space-y-3">

          {insights.verificationNeeds.map((item) => (

            <article
              key={item.category}
              className="rounded-xl border border-[#243554] p-4"
            >

              <div className="flex flex-wrap items-center justify-between gap-2">

                <h3 className="font-semibold text-white">

                  {item.label}

                </h3>

                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-400">

                  {item.notTestedChecks} not tested

                </span>

              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">

                {item.recommendedAction}

              </p>

            </article>

          ))}

          {insights.verificationNeeds.length === 0 && (

            <p className="text-sm text-slate-400">

              No additional verification requirements
              identified by current rules.

            </p>

          )}

        </div>

      </section>

      {/* ====================================
          Recommended Next Actions
      ==================================== */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-2 text-xl font-bold text-white">

          <ListChecks
            size={24}
            className="text-blue-400"
          />

          Recommended Next Actions

        </h2>

        <div className="mt-6 space-y-4">

          {insights.nextActions.map((item) => (

            <div
              key={item.order}
              className="flex items-start gap-3 rounded-xl border border-[#243554] bg-[#0b1427] p-4"
            >

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 font-bold text-blue-400">

                {item.order}

              </div>

              <div className="min-w-0 flex-1">

                <h3 className="font-semibold text-white">

                  {item.title}

                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-300">

                  {item.description}

                </p>

                <p className="mt-2 text-xs capitalize text-blue-400">

                  {item.priority} priority

                </p>

              </div>

              <ArrowRight
                size={18}
                className="shrink-0 text-slate-500"
              />

            </div>

          ))}

          {insights.nextActions.length === 0 && (

            <p className="text-sm text-slate-400">

              No additional actions available.

            </p>

          )}

        </div>

      </section>

      {/* ====================================
          Analysis Limitations
      ==================================== */}

      <section className="premium-card p-5">

        <h2 className="flex items-center gap-2 font-bold text-white">

          <Info
            size={20}
            className="text-blue-400"
          />

          Insights Limitations

        </h2>

        <ul className="mt-4 space-y-3">

          {insights.limitations.map((item, index) => (

            <li
              key={index}
              className="flex items-start gap-2 text-sm leading-relaxed text-slate-400"
            >

              <Info
                size={15}
                className="mt-1 shrink-0 text-blue-400"
              />

              {item}

            </li>

          ))}

        </ul>

      </section>

    </div>
  );
}

export default AIInsights;