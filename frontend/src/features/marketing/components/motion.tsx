"use client"

import { useRef, type ReactNode } from "react"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion"
import { cn } from "@/lib/utils"

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

/** Fades and lifts its children in the first time they scroll into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 14,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.45, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

/** Children pop in one after another with a little bounce. */
export function Stagger({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      variants={{ shown: { transition: { staggerChildren: 0.08 } } }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 30, scale: 0.96 },
        shown: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { type: "spring", stiffness: 260, damping: 22 },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

/** A gentle up-and-down drift, for floating chips and phones. */
export function Float({
  children,
  className,
  distance = 10,
  duration = 6,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  distance?: number
  duration?: number
  delay?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      animate={reduce ? { y: 0 } : { y: [0, -Math.min(distance, 3), 0] }}
      transition={{
        duration: Math.max(duration, 6),
        ease: "easeInOut",
        repeat: reduce ? 0 : Infinity,
        delay,
      }}
    >
      {children}
    </motion.div>
  )
}

/** A card that tilts toward the pointer and lifts on hover. */
export function TiltCard({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const sx = useSpring(rx, { stiffness: 200, damping: 20 })
  const sy = useSpring(ry, { stiffness: 200, damping: 20 })

  return (
    <motion.div
      className={cn("[transform-style:preserve-3d]", className)}
      style={
        reduce
          ? undefined
          : { rotateX: sx, rotateY: sy, transformPerspective: 900 }
      }
      whileHover={reduce ? undefined : { y: -2 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return
        const r = e.currentTarget.getBoundingClientRect()
        rx.set(((e.clientY - r.top) / r.height - 0.5) * -3)
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 3)
      }}
      onPointerLeave={() => {
        rx.set(0)
        ry.set(0)
      }}
    >
      {children}
    </motion.div>
  )
}

/** The hero's three phones: as the page scrolls, the side phones fan out and
 *  the centre one rises. `progress` drives every layer from one scroll value. */
export function HeroStage({
  center,
  left,
  right,
  chips,
}: {
  center: ReactNode
  left: ReactNode
  right: ReactNode
  chips?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const p: MotionValue<number> = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
  })
  const leftX = useTransform(p, [0.3, 0.7], [0, -40])
  const rightX = useTransform(p, [0.3, 0.7], [0, 40])
  const leftR = useTransform(p, [0.3, 0.7], [-8, -12])
  const rightR = useTransform(p, [0.3, 0.7], [8, 12])
  const centerY = useTransform(p, [0.3, 0.7], [0, -30])

  return (
    <div
      ref={ref}
      className="relative mx-auto flex h-[560px] w-full max-w-[760px] items-end justify-center sm:h-[640px]"
    >
      <motion.div
        className="absolute bottom-6 left-1/2 hidden -translate-x-[118%] sm:block"
        style={reduce ? { rotate: -8 } : { x: leftX, rotate: leftR }}
        initial={reduce ? false : { opacity: 0, x: 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1, ease: EASE, delay: 0.35 }}
      >
        {left}
      </motion.div>
      <motion.div
        className="absolute bottom-6 left-1/2 hidden translate-x-[18%] sm:block"
        style={reduce ? { rotate: 8 } : { x: rightX, rotate: rightR }}
        initial={reduce ? false : { opacity: 0, x: -60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1, ease: EASE, delay: 0.35 }}
      >
        {right}
      </motion.div>
      <motion.div
        className="relative z-10"
        style={reduce ? undefined : { y: centerY }}
        initial={reduce ? false : { opacity: 0, y: 80 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: EASE, delay: 0.1 }}
      >
        {center}
      </motion.div>
      {chips}
    </div>
  )
}

/** An endless horizontal ribbon. Pauses on hover; static with reduced motion. */
export function Marquee({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "group relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]",
        className
      )}
    >
      {[0, 1].map((i) => (
        <div
          key={i}
          aria-hidden={i === 1}
          className="flex shrink-0 animate-[marquee_38s_linear_infinite] items-center gap-3 pr-3 group-hover:[animation-play-state:paused] motion-reduce:animate-none"
        >
          {children}
        </div>
      ))}
    </div>
  )
}
