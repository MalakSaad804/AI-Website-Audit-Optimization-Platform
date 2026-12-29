import type { ReactNode, MouseEvent } from "react";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "motion/react";

interface AnimatedCardProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

function AnimatedCard({
  children,
  className = "",
  delay = 0,
}: AnimatedCardProps) {
  const reduceMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseX = useSpring(x, {
    stiffness: 180,
    damping: 20,
  });

  const mouseY = useSpring(y, {
    stiffness: 180,
    damping: 20,
  });

  const rotateX = useTransform(
    mouseY,
    [-0.5, 0.5],
    [7, -7]
  );

  const rotateY = useTransform(
    mouseX,
    [-0.5, 0.5],
    [-7, 7]
  );

  const handleMouseMove = (
    event: MouseEvent<HTMLDivElement>
  ) => {
    if (reduceMotion) return;

    const rect =
      event.currentTarget.getBoundingClientRect();

    x.set(
      (event.clientX - rect.left) / rect.width - 0.5
    );

    y.set(
      (event.clientY - rect.top) / rect.height - 0.5
    );
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : { opacity: 0, y: 20 }
      }
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="h-full"
      style={{ perspective: 1000 }}
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX: reduceMotion ? 0 : rotateX,
          rotateY: reduceMotion ? 0 : rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={
          reduceMotion ? undefined : { scale: 1.025 }
        }
        className={`premium-card h-full ${className}`}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export default AnimatedCard;