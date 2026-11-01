"use client"

import { useRef, type ReactNode } from "react"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion"
import { cn } from "@/lib/utils"

// Extra motion for the public site. Every effect animates transform or
// opacity only, and each one stands still with prefers-reduced-motion.

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** A thin mint bar along the top that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  })
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-m-surface"
      style={{ scaleX }}
    />
  )
}

/** Words that rise and come into focus one after another. */
export function WordsReveal({
  text,
  delay = 0,
  wordClassName,
}: {
  text: string
  delay?: number
  wordClassName?: string
}) {
  const reduce = useReducedMotion()
  const words = text.split(" ")
  return (
    <>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block whitespace-pre">
          <motion.span
            className={cn("inline-block", wordClassName)}
            initial={
              reduce ? false : { opacity: 0, y: "0.45em", filter: "blur(10px)" }
            }
            // Drop the filter once settled: even blur(0px) keeps each word
            // on its own filtered layer for the life of the page.
            animate={{
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              transitionEnd: { filter: "none" },
            }}
            transition={{ duration: 0.8, ease: EASE, delay: delay + i * 0.08 }}
          >
            {word}
          </motion.span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  )
}

/** A glow that follows the pointer across a section. */
export function Spotlight({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  return (
    <div
      ref={ref}
      className={cn("group/spot relative", className)}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return
        const r = ref.current.getBoundingClientRect()
        ref.current.style.setProperty("--spot-x", `${e.clientX - r.left}px`)
        ref.current.style.setProperty("--spot-y", `${e.clientY - r.top}px`)
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover/spot:opacity-100"
        style={{
          background:
            "radial-gradient(520px circle at var(--spot-x, 50%) var(--spot-y, 30%), rgba(69, 211, 155, 0.22), transparent 60%)",
        }}
      />
      {children}
    </div>
  )
}

/** A card with a highlight that tracks the pointer along its border. */
export function SpotlightCard({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div
      ref={ref}
      className={cn("group/card relative rounded-[28px] p-px", className)}
      onPointerMove={(e) => {
        if (!ref.current) return
        const r = ref.current.getBoundingClientRect()
        ref.current.style.setProperty("--card-x", `${e.clientX - r.left}px`)
        ref.current.style.setProperty("--card-y", `${e.clientY - r.top}px`)
      }}
      style={{
        background:
          "radial-gradient(280px circle at var(--card-x, 50%) var(--card-y, 0%), rgba(47, 191, 135, 0.7), rgba(220, 239, 228, 0.9) 45%)",
      }}
    >
      <div className="relative h-full overflow-hidden rounded-[27px]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          style={{
            background:
              "radial-gradient(240px circle at var(--card-x, 50%) var(--card-y, 0%), rgba(255, 255, 255, 0.55), transparent 70%)",
          }}
        />
        {children}
      </div>
    </div>
  )
}

/** Pulls its child gently toward the pointer. */
export function Magnetic({
  children,
  strength = 0.25,
  className,
}: {
  children: ReactNode
  strength?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 220, damping: 18 })
  const sy = useSpring(y, { stiffness: 220, damping: 18 })
  return (
    <motion.div
      className={className}
      style={reduce ? undefined : { x: sx, y: sy }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return
        const r = e.currentTarget.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width / 2) * strength)
        y.set((e.clientY - r.top - r.height / 2) * strength)
      }}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      {children}
    </motion.div>
  )
}

/** Twinkling sparkles scattered over a section. Decorative. */
export function SparkleField({
  count = 18,
  className,
}: {
  count?: number
  className?: string
}) {
  // Fixed positions (no randomness), so server and client render the same.
  const dots = Array.from({ length: count }, (_, i) => ({
    left: `${(i * 37 + 11) % 100}%`,
    top: `${(i * 53 + 7) % 100}%`,
    size: 3 + ((i * 7) % 5),
    delay: `${(i * 0.37) % 4}s`,
    duration: `${3 + ((i * 11) % 4)}s`,
    color: i % 3 === 0 ? "#FFD766" : i % 3 === 1 ? "#45D39B" : "#8FD3F4",
  }))
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden",
        className
      )}
    >
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-[twinkle_var(--d)_ease-in-out_infinite] motion-reduce:animate-none"
          style={
            {
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              backgroundColor: d.color,
              boxShadow: `0 0 ${d.size * 3}px ${d.color}`,
              animationDelay: d.delay,
              "--d": d.duration,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** A bar that fills to `value` (0-1) when it scrolls into view. */
export function FillBar({
  value,
  className,
  barClassName,
}: {
  value: number
  className?: string
  barClassName?: string
}) {
  const reduce = useReducedMotion()
  return (
    <div
      className={cn("h-2 overflow-hidden rounded-full bg-m-line", className)}
    >
      <motion.div
        className={cn("h-full rounded-full", barClassName)}
        initial={reduce ? false : { width: 0 }}
        whileInView={{ width: `${value * 100}%` }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
        style={reduce ? { width: `${value * 100}%` } : undefined}
      />
    </div>
  )
}

/** Moves its child against the scroll for a gentle parallax. */
export function Parallax({
  children,
  distance = 80,
  className,
}: {
  children: ReactNode
  distance?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance])
  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduce ? undefined : { y }}
    >
      {children}
    </motion.div>
  )
}
