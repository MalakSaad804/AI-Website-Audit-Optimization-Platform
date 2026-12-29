import {
  motion,
  useReducedMotion,
} from "motion/react";

interface ScoreRingProps {
  score: number | null;
  label?: string;
  size?: number;
}

function ScoreRing({
  score,
  label = "Website Health",
  size = 150,
}: ScoreRingProps) {
  const reduceMotion = useReducedMotion();

  const value =
    score !== null && Number.isFinite(score)
      ? Math.max(0, Math.min(100, score))
      : null;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const color =
    value === null
      ? "#64748b"
      : value >= 90
        ? "#22c55e"
        : value >= 50
          ? "#f59e0b"
          : "#ef4444";

  const offset =
    circumference -
    ((value ?? 0) / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3">

      <div
        className="relative"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`${label}: ${
          value === null ? "Not audited" : `${value}/100`
        }`}
      >
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full -rotate-90"
        >
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#263550"
            strokeWidth="9"
          />

          <motion.circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{
              strokeDashoffset: reduceMotion
                ? offset
                : circumference,
            }}
            animate={{
              strokeDashoffset: offset,
            }}
            transition={{
              duration: reduceMotion ? 0 : 1.2,
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-4xl font-bold"
            style={{ color }}
          >
            {value ?? "—"}
          </span>

          <span className="text-xs text-slate-400">
            / 100
          </span>
        </div>

      </div>

      <p className="text-sm font-medium text-slate-300">
        {label}
      </p>

    </div>
  );
}

export default ScoreRing;