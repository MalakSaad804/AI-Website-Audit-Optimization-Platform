import { ScanSearch } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

interface AuditScannerProps {
  progress: number;
  status: string;
}

function AuditScanner({
  progress,
  status,
}: AuditScannerProps) {
  const reduceMotion = useReducedMotion();

  const safeProgress = Number.isFinite(progress)
    ? Math.max(0, Math.min(100, progress))
    : 0;

  return (
    <div
      className="premium-card flex flex-col items-center p-8"
      role="status"
    >

      <div className="relative flex h-40 w-40 items-center justify-center">

        <motion.div
          className="absolute inset-0 rounded-full border border-blue-500/40"
          animate={
            reduceMotion
              ? undefined
              : {
                  scale: [1, 1.2, 1],
                  opacity: [0.8, 0.2, 0.8],
                }
          }
          transition={{
            duration: 2,
            repeat: Infinity,
          }}
        />

        <motion.div
          className="absolute inset-3 rounded-full border-2 border-dashed border-blue-400"
          animate={
            reduceMotion
              ? undefined
              : { rotate: 360 }
          }
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "linear",
          }}
        />

        <div className="rounded-2xl bg-blue-500/15 p-5 text-blue-400">
          <ScanSearch size={44} />
        </div>

      </div>

      <h2 className="mt-6 text-xl font-bold text-white">
        Website Analysis
      </h2>

      <p className="mt-2 text-sm text-slate-400">
        {status}
      </p>

      <div
        className="mt-6 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-800"
        role="progressbar"
        aria-label="Audit progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeProgress}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
          animate={{
            width: `${safeProgress}%`,
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.4,
          }}
        />
      </div>

      <p className="mt-3 font-semibold text-blue-400">
        {safeProgress}%
      </p>

    </div>
  );
}

export default AuditScanner;