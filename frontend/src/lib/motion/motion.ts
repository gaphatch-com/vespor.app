import type { Transition, Variants } from "framer-motion"

// Re-export so components import everything motion-related from one place.
export { useReducedMotion, AnimatePresence, motion } from "framer-motion"

/**
 * The motion system: three durations, one easing. Mirrored as CSS vars in
 * globals.css (--dur-fast/--dur-base/--dur-slow, --ease-out) for the CSS
 * micro-interactions (hover, press, tick fills, checkbox).
 *
 *   fast 150ms — enters, hovers, palette/dropdown settles
 *   base 250ms — list add/remove/reorder, tab panes, sheet/dialog presence
 *   slow 400ms — one-off hero/gauge reveals only
 */
export const DUR = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
} as const

/** The single easing curve (ease-out-quint family). Never use another. */
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** Same curve for hand-written CSS. */
export const EASE_CSS = "cubic-bezier(0.22, 1, 0.36, 1)"

export const tFast: Transition = { duration: DUR.fast, ease: EASE }
export const tBase: Transition = { duration: DUR.base, ease: EASE }
export const tSlow: Transition = { duration: DUR.slow, ease: EASE }

/** Route-level enter (PageTransition). Enter-only — no exit wait, ever. */
export const pageEnter: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0, transition: tFast },
}

/** One list row. Pair with `listStagger` on the parent. */
export const listItem: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: tBase },
  exit: { opacity: 0, transition: tFast },
}

/** Parent container for staggered list entrances (30ms per child). */
export const listStagger: Variants = {
  animate: { transition: { staggerChildren: 0.03 } },
}

/** Overlay/sheet/dialog presence (used with AnimatePresence). */
export const presence: Variants = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1, transition: tBase },
  exit: { opacity: 0, scale: 0.98, transition: tFast },
}

/**
 * Reduced-motion helper: pass framer props through only when motion is
 * allowed. `useReducedMotion()` returns boolean | null; null means "unknown"
 * and is treated as motion-allowed (matches current app behavior).
 *
 *   const reduce = useReducedMotion()
 *   <motion.li {...motionSafe(reduce, { variants: listItem })} />
 */
export function motionSafe<T>(
  reduceMotion: boolean | null | undefined,
  value: T
): T | undefined {
  return reduceMotion ? undefined : value
}
