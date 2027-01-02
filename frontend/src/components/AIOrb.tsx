import { motion, useReducedMotion } from "motion/react";
import { BrainCircuit, Sparkles } from "lucide-react";

interface AIOrbProps {
  isGenerating?: boolean;
  size?: number;
}

const particles = [
  { x: 50, y: 5 },
  { x: 82, y: 18 },
  { x: 95, y: 50 },
  { x: 82, y: 82 },
  { x: 50, y: 95 },
  { x: 18, y: 82 },
  { x: 5, y: 50 },
  { x: 18, y: 18 },
];

function AIOrb({
  isGenerating = false,
  size = 280,
}: AIOrbProps) {
  const reduceMotion = useReducedMotion();

  const speed = isGenerating ? 4 : 14;

  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex aspect-square items-center justify-center"
      style={{
        width: size,
        maxWidth: "100%",
        perspective: "800px",
      }}
    >
      {/* Background Glow */}

      <motion.div
        className="absolute inset-4 rounded-full bg-blue-600/20 blur-3xl"
        animate={
          reduceMotion
            ? { opacity: 0.5 }
            : {
                opacity: [0.35, 0.8, 0.35],
                scale: [0.9, 1.15, 0.9],
              }
        }
        transition={{
          duration: 3,
          repeat: reduceMotion ? 0 : Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Outer Ring */}

      <motion.div
        className="absolute inset-2 rounded-full border border-blue-400/30"
        animate={{
          rotate: reduceMotion ? 0 : 360,
        }}
        transition={{
          duration: speed,
          repeat: reduceMotion ? 0 : Infinity,
          ease: "linear",
        }}
      >
        <div className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_18px_#67e8f9]" />

        <div className="absolute bottom-0 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-blue-400 shadow-[0_0_15px_#60a5fa]" />
      </motion.div>

      {/* Dashed Orbit */}

      <motion.div
        className="absolute inset-7 rounded-full border border-dashed border-cyan-400/30"
        animate={{
          rotate: reduceMotion ? 0 : -360,
        }}
        transition={{
          duration: speed * 1.5,
          repeat: reduceMotion ? 0 : Infinity,
          ease: "linear",
        }}
      />

      {/* Three-Dimensional Orbital Rings */}

      {[0, 60, 120].map((angle, index) => (
        <motion.div
          key={angle}
          className="absolute inset-[12%] rounded-full border border-blue-400/40"
          style={{
            rotateX: 65,
            rotateZ: angle,
            transformStyle: "preserve-3d",
          }}
          animate={
            reduceMotion
              ? { rotateZ: angle }
              : {
                  rotateZ: [
                    angle,
                    angle + 360,
                  ],
                }
          }
          transition={{
            duration: speed + index * 4,
            repeat: reduceMotion ? 0 : Infinity,
            ease: "linear",
          }}
        >
          <div className="absolute left-1/2 top-0 h-2 w-2 rounded-full bg-cyan-200 shadow-[0_0_15px_#67e8f9]" />
        </motion.div>
      ))}

      {/* Floating Particles */}

      {particles.map((particle, index) => (
        <motion.span
          key={index}
          className="absolute h-1.5 w-1.5 rounded-full bg-blue-300 shadow-[0_0_12px_#93c5fd]"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
          }}
          animate={
            reduceMotion
              ? { opacity: 0.7 }
              : {
                  opacity: [0.2, 1, 0.2],
                  scale: [0.7, 1.5, 0.7],
                }
          }
          transition={{
            duration: 2.5,
            delay: index * 0.2,
            repeat: reduceMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      {/* Central AI Sphere */}

      <motion.div
        className="relative z-10 flex aspect-square w-[46%] items-center justify-center overflow-hidden rounded-full border border-blue-300/50 shadow-[0_0_45px_rgba(37,99,235,0.5)]"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, #93c5fd 0%, #2563eb 30%, #10275c 65%, #050b19 100%)",
        }}
        animate={
          reduceMotion
            ? { y: 0 }
            : {
                y: [-5, 5, -5],
                scale: isGenerating
                  ? [1, 1.08, 1]
                  : [1, 1.03, 1],
              }
        }
        transition={{
          duration: isGenerating ? 1.5 : 4,
          repeat: reduceMotion ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        {/* Inner Sphere Reflection */}

        <div className="absolute left-[15%] top-[8%] h-[25%] w-[55%] rounded-full bg-white/20 blur-md" />

        <div className="absolute inset-2 rounded-full border border-white/10" />

        {/* AI Icon */}

        <motion.div
          animate={
            reduceMotion
              ? { opacity: 1 }
              : {
                  opacity: [0.75, 1, 0.75],
                }
          }
          transition={{
            duration: 2,
            repeat: reduceMotion ? 0 : Infinity,
          }}
        >
          <BrainCircuit
            size={48}
            strokeWidth={1.5}
            className="text-white drop-shadow-[0_0_15px_#93c5fd]"
          />
        </motion.div>
      </motion.div>

      {/* Sparkle Accent */}

      <motion.div
        className="absolute right-[15%] top-[14%] text-cyan-200"
        animate={
          reduceMotion
            ? { opacity: 1 }
            : {
                y: [-4, 4, -4],
                opacity: [0.4, 1, 0.4],
              }
        }
        transition={{
          duration: 3,
          repeat: reduceMotion ? 0 : Infinity,
        }}
      >
        <Sparkles size={20} />
      </motion.div>
    </div>
  );
}

export default AIOrb;