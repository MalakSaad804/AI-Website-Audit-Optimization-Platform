import {
  ScanSearch,
  Globe,
  Search,
  Gauge,
  Accessibility,
  Smartphone,
  ShieldCheck,
  FileText,
  ClipboardCheck,
  CheckCircle2,
  Circle,
  LoaderCircle,
  Activity,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

// ==========================================
// Component Props
// ==========================================

interface AuditScannerProps {
  progress: number;
  status: string;
}

// ==========================================
// Audit Scanning Stages
// ==========================================

const scanningStages = [
  {
    title: "Validating Website URL",
    description: "Checking website address and safety.",
    icon: ShieldCheck,
    start: 0,
    end: 10,
  },
  {
    title: "Fetching Website Data",
    description: "Retrieving public website content.",
    icon: Globe,
    start: 10,
    end: 20,
  },
  {
    title: "SEO Analysis",
    description: "Analyzing metadata and search visibility.",
    icon: Search,
    start: 20,
    end: 35,
  },
  {
    title: "Performance Analysis",
    description: "Evaluating response time and page resources.",
    icon: Gauge,
    start: 35,
    end: 50,
  },
  {
    title: "Accessibility Analysis",
    description: "Checking accessibility indicators.",
    icon: Accessibility,
    start: 50,
    end: 65,
  },
  {
    title: "Mobile Responsiveness",
    description: "Evaluating mobile compatibility indicators.",
    icon: Smartphone,
    start: 65,
    end: 75,
  },
  {
    title: "Security Analysis",
    description: "Reviewing public security configurations.",
    icon: ShieldCheck,
    start: 75,
    end: 85,
  },
  {
    title: "Content Quality",
    description: "Analyzing content structure and readability.",
    icon: FileText,
    start: 85,
    end: 95,
  },
  {
    title: "Generating Audit Report",
    description: "Calculating scores and saving findings.",
    icon: ClipboardCheck,
    start: 95,
    end: 100,
  },
];

// ==========================================
// Audit Scanner Component
// ==========================================

function AuditScanner({
  progress,
  status,
}: AuditScannerProps) {
  const reduceMotion = useReducedMotion();

  const safeProgress = Number.isFinite(progress)
    ? Math.max(0, Math.min(100, progress))
    : 0;

  const displayProgress = Math.floor(safeProgress);

  const completedStages = scanningStages.filter(
    (stage) => safeProgress >= stage.end
  ).length;

  const circumference = 2 * Math.PI * 88;

  const strokeOffset =
    circumference -
    (safeProgress / 100) * circumference;

  const isFinalizing = safeProgress >= 100;

  return (
    <section
      className="premium-card overflow-hidden p-5 sm:p-8"
      aria-label="Website audit scanner"
    >

      {/* Scanner Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="rounded-xl border border-blue-400/25 bg-blue-500/10 p-3 text-blue-400">

            <ScanSearch size={25} />

          </div>

          <div>

            <h2 className="text-xl font-bold text-white">
              Website Analysis
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Intelligent website auditing
            </p>

          </div>

        </div>

        <div className="flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">

          <motion.span
            className="h-2 w-2 rounded-full bg-blue-400"
            animate={
              reduceMotion
                ? undefined
                : {
                    opacity: [1, 0.3, 1],
                  }
            }
            transition={{
              duration: 1.5,
              repeat: Infinity,
            }}
          />

          {isFinalizing
            ? "Retrieving Report"
            : "Audit In Progress"}

        </div>

      </div>

      {/* Main Scanner Layout */}

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[0.85fr_1.15fr]">

        {/* Left Scanner Panel */}

        <div className="flex min-w-0 flex-col items-center rounded-2xl border border-blue-400/15 bg-[#080f22] p-5 sm:p-7">

          {/* Animated Radar */}

          <div
            className="relative flex aspect-square w-full max-w-[280px] items-center justify-center overflow-hidden rounded-full"
            aria-hidden="true"
          >

            {/* Radar Grid */}

            <div className="absolute inset-2 rounded-full border border-blue-500/20" />

            <div className="absolute inset-[12%] rounded-full border border-dashed border-blue-500/25" />

            <div className="absolute inset-[23%] rounded-full border border-blue-500/20" />

            <div className="absolute inset-[34%] rounded-full border border-blue-500/20" />

            {/* Crosshair */}

            <div className="absolute left-1/2 top-0 h-full w-px bg-blue-500/15" />

            <div className="absolute left-0 top-1/2 h-px w-full bg-blue-500/15" />

            {/* Radar Sweep */}

            <motion.div
              className="absolute inset-3 rounded-full"
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg, transparent 270deg, rgba(59,130,246,0.04) 300deg, rgba(59,130,246,0.35) 359deg, transparent 360deg)",
              }}
              animate={
                reduceMotion || isFinalizing
                  ? undefined
                  : {
                      rotate: 360,
                    }
              }
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "linear",
              }}
            />

            {/* Pulsating Radar Ring */}

            <motion.div
              className="absolute inset-[15%] rounded-full border border-cyan-400/40"
              animate={
                reduceMotion || isFinalizing
                  ? undefined
                  : {
                      scale: [0.9, 1.15, 0.9],
                      opacity: [0.7, 0.15, 0.7],
                    }
              }
              transition={{
                duration: 2.5,
                repeat: Infinity,
              }}
            />

            {/* Radar Points */}

            {[
              { top: "20%", left: "36%" },
              { top: "30%", left: "78%" },
              { top: "72%", left: "23%" },
              { top: "80%", left: "65%" },
            ].map((point, index) => (
              <motion.span
                key={index}
                className="absolute h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]"
                style={{
                  top: point.top,
                  left: point.left,
                }}
                animate={
                  reduceMotion || isFinalizing
                    ? undefined
                    : {
                        opacity: [0.3, 1, 0.3],
                        scale: [0.8, 1.3, 0.8],
                      }
                }
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: index * 0.4,
                }}
              />
            ))}

            {/* Circular Progress */}

            <svg
              viewBox="0 0 200 200"
              className="absolute inset-[12%] h-[76%] w-[76%] -rotate-90"
            >

              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                stroke="#1e293b"
                strokeWidth="5"
              />

              <motion.circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{
                  strokeDashoffset: strokeOffset,
                }}
                transition={{
                  duration: reduceMotion ? 0 : 0.4,
                }}
              />

            </svg>

            {/* Center Progress */}

            <div className="relative z-10 flex h-[48%] w-[48%] flex-col items-center justify-center rounded-full border border-blue-400/30 bg-[#0b1933] shadow-[0_0_35px_rgba(59,130,246,0.18)]">

              <ScanSearch
                size={30}
                className="text-blue-400"
              />

              <span className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                {displayProgress}%
              </span>

              <span className="mt-1 text-xs text-slate-400">
                {isFinalizing
                  ? "Finalizing"
                  : "Progress"}
              </span>

            </div>

          </div>

          {/* Current Backend Status */}

          <div
            className="mt-6 w-full text-center"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >

            <h3 className="text-lg font-semibold text-white">

              {isFinalizing
                ? "Retrieving Audit Results"
                : "Analyzing Website"}

            </h3>

            <p className="mt-2 break-words text-sm leading-6 text-slate-400">

              {isFinalizing
                ? "Loading the saved audit report..."
                : status || "Preparing website analysis..."}

            </p>

          </div>

          {/* Linear Progress */}

          <div className="mt-7 w-full">

            <div className="mb-3 flex items-center justify-between">

              <span className="text-sm font-medium text-slate-300">
                Overall Progress
              </span>

              <span className="text-sm font-bold text-blue-400">
                {displayProgress}%
              </span>

            </div>

            <div
              className="h-3 w-full overflow-hidden rounded-full bg-slate-800"
              role="progressbar"
              aria-label="Website audit progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={safeProgress}
            >

              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-400 to-cyan-400"
                initial={false}
                animate={{
                  width: `${safeProgress}%`,
                }}
                transition={{
                  duration: reduceMotion ? 0 : 0.4,
                }}
              />

            </div>

          </div>

          {/* Scanner Summary */}

          <div className="mt-6 grid w-full grid-cols-2 gap-3">

            <div className="rounded-xl border border-blue-400/15 bg-blue-500/5 p-4 text-center">

              <p className="text-xs text-slate-400">
                Stages Passed
              </p>

              <p className="mt-2 text-xl font-bold text-white">
                {completedStages}/
                {scanningStages.length}
              </p>

            </div>

            <div className="rounded-xl border border-blue-400/15 bg-blue-500/5 p-4 text-center">

              <p className="text-xs text-slate-400">
                Audit Status
              </p>

              <p className="mt-2 text-sm font-semibold text-blue-400">

                {isFinalizing
                  ? "Finalizing"
                  : "Scanning"}

              </p>

            </div>

          </div>

          {/* Backend Progress Notice */}

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">

            <Activity
              size={15}
              className="shrink-0 text-blue-400"
            />

            Progress reported by the audit engine

          </div>

        </div>

        {/* Right Scanning Stages Panel */}

        <div className="min-w-0">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <div>

              <h3 className="text-lg font-bold text-white">
                Analysis Stages
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Track the website audit process.
              </p>

            </div>

            <span className="rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-300">
              {completedStages} of{" "}
              {scanningStages.length}
            </span>

          </div>

          <div className="space-y-3">

            {scanningStages.map((stage) => {
              const Icon = stage.icon;

              const completed =
                safeProgress >= stage.end;

              const active =
                safeProgress >= stage.start &&
                safeProgress < stage.end;

              return (
                <div
                  key={stage.title}
                  className={`flex items-center gap-3 rounded-xl border p-3 sm:p-4 transition-colors duration-300 ${
                    completed
                      ? "border-green-500/20 bg-green-500/5"
                      : active
                        ? "border-blue-400/40 bg-blue-500/10"
                        : "border-slate-700/40 bg-slate-900/30"
                  }`}
                >

                  {/* Stage Icon */}

                  <div
                    className={`shrink-0 rounded-lg p-3 ${
                      completed
                        ? "bg-green-500/10 text-green-400"
                        : active
                          ? "bg-blue-500/15 text-blue-400"
                          : "bg-slate-800 text-slate-500"
                    }`}
                  >

                    <Icon size={20} />

                  </div>

                  {/* Stage Information */}

                  <div className="min-w-0 flex-1">

                    <h4
                      className={`text-sm font-semibold ${
                        completed
                          ? "text-green-300"
                          : active
                            ? "text-blue-300"
                            : "text-slate-400"
                      }`}
                    >
                      {stage.title}
                    </h4>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      {stage.description}
                    </p>

                  </div>

                  {/* Stage Status */}

                  <div className="flex shrink-0 items-center gap-2">

                    {completed ? (

                      <>

                        <CheckCircle2
                          size={19}
                          className="text-green-400"
                        />

                        <span className="hidden text-xs font-medium text-green-400 sm:inline">
                          Finished
                        </span>

                      </>

                    ) : active ? (

                      <>

                        <LoaderCircle
                          size={19}
                          className={`text-blue-400 ${
                            reduceMotion
                              ? ""
                              : "animate-spin"
                          }`}
                        />

                        <span className="hidden text-xs font-medium text-blue-400 sm:inline">
                          Scanning
                        </span>

                      </>

                    ) : (

                      <>

                        <Circle
                          size={18}
                          className="text-slate-600"
                        />

                        <span className="hidden text-xs text-slate-500 sm:inline">
                          Waiting
                        </span>

                      </>

                    )}

                  </div>

                </div>
              );
            })}

          </div>

        </div>

      </div>

      {/* Scanner Footer */}

      <div className="mt-7 rounded-xl border border-blue-400/15 bg-blue-500/5 p-4">

        <div className="flex items-start gap-3">

          <ShieldCheck
            size={21}
            className="shrink-0 text-blue-400"
          />

          <div>

            <h4 className="text-sm font-semibold text-blue-300">
              Public Website Analysis
            </h4>

            <p className="mt-1 text-xs leading-6 text-slate-400">
              The audit engine analyzes publicly accessible
              website information. Some advanced checks
              may not be available. Progress represents
              processing stages, not the percentage of
              website checks passed.
            </p>

          </div>

        </div>

      </div>

    </section>
  );
}

export default AuditScanner;