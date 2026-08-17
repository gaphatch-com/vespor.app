"use client"

import { type ReactNode } from "react"
import { DUR, EASE, motion, useReducedMotion } from "@/lib/motion/motion"

interface RevealProps {
  children: ReactNode
  /** Stagger delay in seconds, for a row of cards revealing in sequence. */
  delay?: number
  className?: string
  /** Starting vertical offset in px — how far the content rises into place. */
  y?: number
}

/**
 * Scroll-triggered reveal for marketing sections — content fades and rises
 * into place once as it enters the viewport. Uses the one motion vocabulary
 * (slow reveal, single easing). Reduced-motion users get the content
 * immediately with no animation.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  y = 16,
}: RevealProps) {
  const reduce = useReducedMotion()

  if (reduce) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: DUR.slow, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
