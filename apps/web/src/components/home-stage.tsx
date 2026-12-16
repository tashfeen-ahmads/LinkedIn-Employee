"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect, type ReactNode } from "react";

/*
 * The hero's 3D scene, and the only part of it that needs a script.
 *
 * The cards, their depth and their slow float are CSS: the server's markup is
 * the finished scene, tilted and layered, so a crawler, a link preview and a
 * page whose JavaScript never runs all see it whole. What this adds is the
 * pointer: the plane leans a few degrees towards where the mouse is, and the
 * cards' different depths turn that lean into parallax.
 *
 * Both motion values start at zero, so the server and the client render the
 * same transform and nothing is patched up at hydration. Reduced motion never
 * attaches the listener, and a touch screen has no pointer to follow.
 */
export function HeroStage({
  children,
  label,
  className,
}: {
  children: ReactNode;
  /** Omitted when the scene is decoration inside an `aria-hidden` wrapper. */
  label?: string;
  /** A smaller stage (the article hero) sets its own height through `--stage-h`. */
  className?: string;
}) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 50, damping: 16, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 50, damping: 16, mass: 0.6 });
  const rotateY = useTransform(sx, [-1, 1], [-7, 7]);
  const rotateX = useTransform(sy, [-1, 1], [6, -6]);

  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      x.set((event.clientX / window.innerWidth) * 2 - 1);
      y.set((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced, x, y]);

  return (
    <figure className={className ? `hm-stage ${className}` : "hm-stage"} aria-label={label}>
      <motion.div className="hm-stage-lean" style={{ rotateX, rotateY }}>
        <div className="hm-stage-plane">{children}</div>
      </motion.div>
    </figure>
  );
}
