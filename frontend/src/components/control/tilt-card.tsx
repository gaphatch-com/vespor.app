"use client"

import { type ReactNode, useRef } from "react"
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion"
import { cn } from "@/lib/utils"

/**
 * Pointer-driven 3D tilt. Wrap any panel/card to give it a subtle parallax
 * response to the cursor — the "instrument on a bench" feel. No tilt on touch
 * or when reduced-motion is set. `max` is the peak rotation in degrees.
 */
export function TiltCard({
  children,
  max = 6,
  className,
}: {
  children: ReactNode
  max?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), {
    stiffness: 150,
    damping: 15,
  })
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), {
    stiffness: 150,
    damping: 15,
  })

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType === "touch") return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width)
    py.set((e.clientY - r.top) / r.height)
  }

  function reset() {
    px.set(0.5)
    py.set(0.5)
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{
        rotateX: reduce ? 0 : rx,
        rotateY: reduce ? 0 : ry,
        transformStyle: "preserve-3d",
        transformPerspective: 1000,
      }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  )
}
