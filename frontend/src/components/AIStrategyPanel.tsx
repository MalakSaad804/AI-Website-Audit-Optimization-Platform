import { useState } from "react";

import {
  Workflow,
  ListChecks,
  Code2,
  ShieldCheck,
  Target,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  Circle,
  UserRound,
  AlertTriangle,
  Info,
  TrendingUp,
  FileSearch,
  Layers,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import type {
  AIStrategy,
  AIStrategyTask,
} from "../types/ai";

// ==========================================
// Props
// ==========================================

interface AIStrategyPanelProps {
  strategy: AIStrategy;
}

// ==========================================
// Priority Styles
// ==========================================

const priorityStyles: Record<string, string> = {
  critical:
    "border-red-500/20 bg-red-500/10 text-red-400",

  high:
    "border-orange-500/20 bg-orange-500/10 text-orange-400",

  medium:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  low:
    "border-blue-500/20 bg-blue-500/10 text-blue-400",
};

// ==========================================
// Category Labels
// ==========================================

const categoryLabels: Record<string, string> = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  mobile: "Mobile Responsiveness",
  security: "Security",
  content: "Content Quality",
  general: "General Verification",
};

// ==========================================
// Reusable Task Card
// ==========================================

function StrategyTaskCard({
  task,
}: {
  task: AIStrategyTask;
}) {
  const [expanded, setExpanded] = useState(false);

  const reduceMotion = useReducedMotion();

  const isImplementation =
    task.source === "audit_check";

  return (
    <motion.article
      layout={!reduceMotion}
      className="overflow-hidden rounded-2xl border border-[#243554] bg-[#0b1427]"
    >
      {/* Task Header */}

      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-blue-500/5 sm:p-5"
      >
        <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
          {isImplementation ? (
            <Code2 size={21} />
          ) : (
            <ShieldCheck size={21} />
          )}
        </div>

        <div className="min-w-0 flex-1">

          <h3 className="font-semibold text-white">
            {task.title}
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            {categoryLabels[task.category] ??
              task.category}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">

            <span
              className={`rounded-full border px-3 py-1 text-xs capitalize ${
                priorityStyles[task.priority] ??
                priorityStyles.low
              }`}
            >
              {task.priority} Priority
            </span>

            {task.aiEnhanced && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                <Sparkles size={13} />
                AI Enhanced
              </span>
            )}

            <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-3 py-1 text-xs capitalize text-slate-300">
              <Circle size={12} />
              {task.status}
            </span>

          </div>

        </div>

        {expanded ? (
          <ChevronUp
            size={20}
            className="shrink-0 text-blue-400"
          />
        ) : (
          <ChevronDown
            size={20}
            className="shrink-0 text-blue-400"
          />
        )}

      </button>

      {/* Task Objective */}

      <div className="px-4 pb-4 sm:px-5">

        <div className="rounded-xl border border-[#243554] bg-[#050b19]/60 p-4">

          <p className="flex items-center gap-2 text-xs font-semibold text-blue-300">
            <Target size={16} />
            Task Objective
          </p>

          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {task.objective}
          </p>

        </div>

      </div>

      {/* Expandable Details */}

      <AnimatePresence initial={false}>

        {expanded && (

          <motion.div
            initial={
              reduceMotion
                ? false
                : { height: 0, opacity: 0 }
            }
            animate={{
              height: "auto",
              opacity: 1,
            }}
            exit={{
              height: 0,
              opacity: 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.25,
            }}
            className="overflow-hidden"
          >

            <div className="space-y-4 border-t border-[#243554] p-4 sm:p-5">

              {/* Responsible Role */}

              <div className="rounded-xl border border-[#243554] p-4">

                <h4 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <UserRound
                    size={18}
                    className="text-blue-400"
                  />
                  Suggested Responsible Role
                </h4>

                <p className="mt-2 text-sm text-slate-300">
                  {task.responsibleRole}
                </p>

              </div>

              {/* Original Evidence */}

              {task.finding && (

                <div className="rounded-xl border border-[#243554] p-4">

                  <div className="flex flex-wrap items-center justify-between gap-2">

                    <h4 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <FileSearch
                        size={18}
                        className="text-blue-400"
                      />
                      Original Audit Evidence
                    </h4>

                    {task.evidenceStatus && (
                      <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs capitalize text-amber-400">
                        {task.evidenceStatus}
                      </span>
                    )}

                  </div>

                  <p className="mt-3 break-words text-sm text-slate-300">
                    {task.finding}
                  </p>

                  {task.evidenceId && (
                    <p className="mt-2 text-xs text-slate-500">
                      Evidence: {task.evidenceId}
                    </p>
                  )}

                </div>

              )}

              {/* Implementation Steps */}

              {!!task.implementationSteps?.length && (

                <div className="rounded-xl border border-[#243554] p-4">

                  <h4 className="flex items-center gap-2 font-semibold text-white">
                    <ListChecks
                      size={19}
                      className="text-blue-400"
                    />
                    Implementation Steps
                  </h4>

                  <div className="mt-4 space-y-3">

                    {task.implementationSteps.map(
                      (step, index) => (

                        <div
                          key={index}
                          className="flex items-start gap-3 rounded-xl bg-[#050b19]/60 p-3"
                        >

                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-sm font-bold text-blue-400">
                            {index + 1}
                          </div>

                          <p className="text-sm leading-relaxed text-slate-300">
                            {step}
                          </p>

                        </div>

                      )
                    )}

                  </div>

                </div>

              )}

              {/* Gemini Advice */}

              {task.supplementaryAIAdvice && (

                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

                  <h4 className="flex items-center gap-2 font-semibold text-blue-300">
                    <Sparkles size={19} />
                    Supplementary AI Advice
                  </h4>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {
                      task.supplementaryAIAdvice
                        .explanation
                    }
                  </p>

                  <div className="mt-4 space-y-2">

                    {task.supplementaryAIAdvice.actionSteps.map(
                      (step, index) => (

                        <div
                          key={index}
                          className="flex items-start gap-2 text-sm text-slate-300"
                        >

                          <span className="shrink-0 text-blue-400">
                            {index + 1}.
                          </span>

                          <span>{step}</span>

                        </div>

                      )
                    )}

                  </div>

                  <div className="mt-4 rounded-xl bg-[#050b19]/60 p-3">

                    <p className="text-xs font-semibold text-emerald-400">
                      Potential Benefit
                    </p>

                    <p className="mt-2 text-sm text-slate-300">
                      {
                        task.supplementaryAIAdvice
                          .expectedBenefit
                      }
                    </p>

                  </div>

                  <div className="mt-3 rounded-xl bg-[#050b19]/60 p-3">

                    <p className="text-xs font-semibold text-cyan-400">
                      Suggested AI Verification
                    </p>

                    <p className="mt-2 text-sm text-slate-300">
                      {
                        task.supplementaryAIAdvice
                          .verification
                      }
                    </p>

                  </div>

                  <p className="mt-4 flex items-start gap-2 text-xs text-amber-400">

                    <AlertTriangle
                      size={15}
                      className="shrink-0"
                    />

                    AI suggestions require human review.

                  </p>

                </div>

              )}

              {/* Verification Requirements */}

              {typeof task.notTestedChecks === "number" && (

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

                  <p className="text-sm font-semibold text-amber-400">
                    {task.notTestedChecks} checks require
                    additional verification.
                  </p>

                </div>

              )}

              {/* Expected Outcome */}

              {task.expectedOutcome && (

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

                  <h4 className="flex items-center gap-2 font-semibold text-emerald-400">
                    <TrendingUp size={19} />
                    Expected Outcome
                  </h4>

                  <p className="mt-3 text-sm text-slate-300">
                    {task.expectedOutcome}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Actual improvements depend on
                    implementation and testing.
                  </p>

                </div>

              )}

              {/* Verification */}

              {task.verification && (

                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">

                  <h4 className="flex items-center gap-2 font-semibold text-cyan-400">
                    <ShieldCheck size={19} />
                    Verification Instructions
                  </h4>

                  <p className="mt-3 text-sm text-slate-300">
                    {task.verification.description}
                  </p>

                  <p className="mt-2 text-xs capitalize text-slate-400">
                    Status:{" "}
                    {task.verification.status.replace(
                      /_/g,
                      " "
                    )}
                  </p>

                </div>

              )}

            </div>

          </motion.div>

        )}

      </AnimatePresence>

    </motion.article>
  );
}

// ==========================================
// Main Roadmap Component
// ==========================================

function AIStrategyPanel({
  strategy,
}: AIStrategyPanelProps) {

  const reduceMotion = useReducedMotion();

  const [expandedPhases, setExpandedPhases] =
    useState<number[]>([1]);

  const stats = strategy.statistics;

  const progress = Math.max(
    0,
    Math.min(100, stats.progress)
  );

  const togglePhase = (phase: number) => {

    setExpandedPhases((previous) =>
      previous.includes(phase)
        ? previous.filter((item) => item !== phase)
        : [...previous, phase]
    );

  };

  const summaryCards = [
    {
      label: "Optimization Phases",
      value: stats.totalPhases,
      icon: Layers,
      color: "text-blue-400",
    },
    {
      label: "Total Tasks",
      value: stats.totalTasks,
      icon: ListChecks,
      color: "text-cyan-400",
    },
    {
      label: "Implementation Tasks",
      value: stats.implementationTasks,
      icon: Code2,
      color: "text-violet-400",
    },
    {
      label: "Verification Tasks",
      value: stats.verificationTasks,
      icon: ShieldCheck,
      color: "text-emerald-400",
    },
  ];

  return (

    <div className="min-w-0 space-y-6">

      {/* Roadmap Hero */}

      <motion.section
        initial={
          reduceMotion
            ? false
            : { opacity: 0, y: 15 }
        }
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#0b1427] via-[#102345] to-[#050b19] p-5 sm:p-8"
      >

        <div className="pointer-events-none absolute -right-10 -top-10 h-60 w-60 rounded-full bg-blue-600/10 blur-3xl" />

        <div className="relative">

          <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">

            <Workflow size={16} />

            INTELLIGENT OPTIMIZATION

          </div>

          <h2 className="mt-5 text-2xl font-bold text-white sm:text-4xl">

            Your Optimization Roadmap

          </h2>

          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">

            {strategy.objective}

          </p>

          <div className="mt-5 flex flex-wrap gap-2">

            <span className="rounded-full bg-blue-500/10 px-3 py-2 text-xs text-blue-300">

              {strategy.source === "ai_enhanced_strategy"
                ? "AI Enhanced Strategy"
                : "Rule-Based Strategy"}

            </span>

            <span className="rounded-full bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">

              Evidence-Based Roadmap

            </span>

          </div>

        </div>

      </motion.section>

      {/* Statistics */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        {summaryCards.map((item) => (

          <motion.div
            key={item.label}
            whileHover={
              reduceMotion
                ? undefined
                : { y: -4 }
            }
            className="premium-card p-4 sm:p-5"
          >

            <item.icon
              size={25}
              className={item.color}
            />

            <p className="mt-4 text-3xl font-bold text-white">

              {item.value}

            </p>

            <p className="mt-2 text-xs text-slate-400 sm:text-sm">

              {item.label}

            </p>

          </motion.div>

        ))}

      </div>

      {/* Progress Overview */}

      <section className="premium-card p-5 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h2 className="flex items-center gap-2 text-lg font-bold text-white">

            <TrendingUp
              size={22}
              className="text-blue-400"
            />

            Implementation Progress

          </h2>

          <span className="text-2xl font-bold text-blue-400">

            {progress}%

          </span>

        </div>

        <div
          role="progressbar"
          aria-label="Implementation progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-5 h-3 overflow-hidden rounded-full bg-slate-800"
        >

          <motion.div
            initial={
              reduceMotion
                ? false
                : { width: 0 }
            }
            animate={{
              width: `${progress}%`,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.8,
            }}
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
          />

        </div>

        <p className="mt-3 text-sm text-slate-400">

          {stats.completedTasks} of {stats.totalTasks}{" "}
          tasks completed

        </p>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#243554] p-3 text-xs text-slate-400">

          <Info
            size={17}
            className="shrink-0 text-blue-400"
          />

          This roadmap displays the initial task status.
          Interactive completion tracking is not enabled.

        </div>

      </section>

      {/* Priority Distribution */}

      <section className="premium-card p-5">

        <h2 className="font-bold text-white">

          Implementation Task Priority Distribution

        </h2>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

          {[
            {
              label: "Critical",
              value: stats.criticalTasks,
              color: "text-red-400",
            },
            {
              label: "High",
              value: stats.highPriorityTasks,
              color: "text-orange-400",
            },
            {
              label: "Medium",
              value: stats.mediumPriorityTasks,
              color: "text-amber-400",
            },
            {
              label: "Low",
              value: stats.lowPriorityTasks,
              color: "text-blue-400",
            },
          ].map((item) => (

            <div
              key={item.label}
              className="rounded-xl border border-[#243554] bg-[#0b1427] p-4"
            >

              <p className={`text-2xl font-bold ${item.color}`}>

                {item.value}

              </p>

              <p className="mt-1 text-xs text-slate-400">

                {item.label} Priority

              </p>

            </div>

          ))}

        </div>

      </section>

      {/* Timeline */}

      <section className="premium-card p-4 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h2 className="flex items-center gap-2 text-xl font-bold text-white">

            <Workflow
              size={24}
              className="text-blue-400"
            />

            Optimization Timeline

          </h2>

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              onClick={() =>
                setExpandedPhases(
                  strategy.phases.map(
                    (phase) => phase.phase
                  )
                )
              }
              className="rounded-lg border border-[#243554] px-3 py-2 text-xs text-blue-300 hover:bg-blue-500/10"
            >

              Expand All

            </button>

            <button
              type="button"
              onClick={() => setExpandedPhases([])}
              className="rounded-lg border border-[#243554] px-3 py-2 text-xs text-slate-300 hover:bg-blue-500/10"
            >

              Collapse All

            </button>

          </div>

        </div>

        <div className="mt-7 space-y-5">

          {strategy.phases.map((phase, index) => {

            const expanded =
              expandedPhases.includes(phase.phase);

            return (

              <div
                key={phase.phase}
                className="relative flex items-start gap-3 sm:gap-5"
              >

                {/* Timeline Connector */}

                {index <
                  strategy.phases.length - 1 && (

                  <div className="absolute bottom-[-20px] left-5 top-10 w-px bg-gradient-to-b from-blue-500/50 to-[#243554]" />

                )}

                {/* Phase Number */}

                <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-[#14294a] font-bold text-blue-400">

                  {phase.phase}

                </div>

                {/* Phase Content */}

                <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#243554] bg-[#0b1427]">

                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() =>
                      togglePhase(phase.phase)
                    }
                    className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-blue-500/5 sm:p-5"
                  >

                    <div className="min-w-0">

                      <h3 className="text-base font-bold text-white sm:text-lg">

                        {phase.title}

                      </h3>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">

                        <span className="inline-flex items-center gap-1">

                          <Clock size={14} />

                          {phase.suggestedTimeline}

                        </span>

                        <span className="inline-flex items-center gap-1">

                          <ListChecks size={14} />

                          {phase.totalTasks} tasks

                        </span>

                      </div>

                      <p className="mt-2 text-xs capitalize text-blue-400">

                        {phase.status.replace(/_/g, " ")}

                      </p>

                    </div>

                    {expanded ? (

                      <ChevronUp
                        size={21}
                        className="shrink-0 text-blue-400"
                      />

                    ) : (

                      <ChevronDown
                        size={21}
                        className="shrink-0 text-blue-400"
                      />

                    )}

                  </button>

                  <AnimatePresence initial={false}>

                    {expanded && (

                      <motion.div
                        initial={
                          reduceMotion
                            ? false
                            : { height: 0, opacity: 0 }
                        }
                        animate={{
                          height: "auto",
                          opacity: 1,
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                        }}
                        transition={{
                          duration: reduceMotion
                            ? 0
                            : 0.3,
                        }}
                        className="overflow-hidden"
                      >

                        <div className="space-y-3 border-t border-[#243554] bg-[#050b19]/40 p-3 sm:p-4">

                          {phase.tasks.map((task) => (

                            <StrategyTaskCard
                              key={task.taskId}
                              task={task}
                            />

                          ))}

                          {phase.tasks.length === 0 && (

                            <p className="flex items-center gap-2 p-3 text-sm text-slate-400">

                              <CheckCircle2
                                size={18}
                                className="text-emerald-400"
                              />

                              No tasks required for this
                              phase.

                            </p>

                          )}

                        </div>

                      </motion.div>

                    )}

                  </AnimatePresence>

                </div>

              </div>

            );

          })}

        </div>

      </section>

      {/* Success Criteria */}

      <section className="premium-card p-5 sm:p-6">

        <h2 className="flex items-center gap-2 text-xl font-bold text-white">

          <Target
            size={24}
            className="text-emerald-400"
          />

          Success Criteria

        </h2>

        <div className="mt-5 grid grid-cols-2 gap-3">

          <div className="rounded-xl border border-[#243554] bg-[#0b1427] p-4">

            <p className="text-xs text-slate-400">

              Baseline Score

            </p>

            <p className="mt-2 text-2xl font-bold text-blue-400">

              {strategy.successCriteria.baselineScore
                ?? "N/A"}

              {strategy.successCriteria.baselineScore
                !== null && "/100"}

            </p>

          </div>

          <div className="rounded-xl border border-[#243554] bg-[#0b1427] p-4">

            <p className="text-xs text-slate-400">

              Baseline Coverage

            </p>

            <p className="mt-2 text-2xl font-bold text-cyan-400">

              {strategy.successCriteria.baselineCoverage
                ?? "N/A"}

              {strategy.successCriteria.baselineCoverage
                !== null && "%"}

            </p>

          </div>

        </div>

        <div className="mt-5 space-y-3">

          {strategy.successCriteria.criteria.map(
            (item, index) => (

              <div
                key={index}
                className="flex items-start gap-3 rounded-xl border border-[#243554] p-4"
              >

                <Target
                  size={20}
                  className="shrink-0 text-blue-400"
                />

                <div>

                  <h3 className="font-semibold text-white">

                    {item.title}

                  </h3>

                  <p className="mt-2 text-sm text-slate-400">

                    {item.measurement}

                  </p>

                </div>

              </div>

            )
          )}

        </div>

      </section>

      {/* Limitations */}

      <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">

        <h2 className="flex items-center gap-2 font-bold text-amber-400">

          <AlertTriangle size={21} />

          Important Implementation Notes

        </h2>

        <ul className="mt-4 space-y-3">

          <li className="text-sm text-slate-300">

            Suggested timelines and developer roles are
            estimates, not confirmed assignments.

          </li>

          {strategy.limitations.map(
            (item, index) => (

              <li
                key={index}
                className="flex items-start gap-2 text-sm text-slate-300"
              >

                <Info
                  size={15}
                  className="mt-1 shrink-0 text-amber-400"
                />

                {item}

              </li>

            )
          )}

        </ul>

      </section>

    </div>

  );
}

export default AIStrategyPanel;