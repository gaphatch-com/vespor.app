"use client"

import { useRef, type ReactNode } from "react"
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion"
import { ArrowUpRight, Check } from "lucide-react"

export function ScrollLayer({
  children,
  className,
  reverse = false,
}: {
  children: ReactNode
  className?: string
  reverse?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const smooth = useSpring(scrollYProgress, { stiffness: 100, damping: 30 })
  const y = useTransform(smooth, [0, 1], reverse ? [-24, 24] : [30, -30])
  const rotate = useTransform(smooth, [0, 1], reverse ? [2, -2] : [-2, 2])
  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduce ? undefined : { y, rotate }}
    >
      {children}
    </motion.div>
  )
}

export function AttendanceArtwork() {
  const reduce = useReducedMotion()
  return (
    <div className="attendance-artwork">
      <div className="artwork-orbit orbit-one" aria-hidden />
      <div className="artwork-orbit orbit-two" aria-hidden />
      <span className="artwork-coordinate" aria-hidden>
        SEM / 03
      </span>
      <ScrollLayer className="attendance-sheet">
        <div className="mb-6 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.14em]">
            The attendance edit
          </span>
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </div>
        <div className="flex items-center gap-5">
          <div className="attendance-dial">
            <svg viewBox="0 0 120 120" aria-hidden>
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="rgb(var(--m-line))"
                strokeWidth="5"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="rgb(var(--m-mint))"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="314.16"
                initial={reduce ? false : { strokeDashoffset: 314.16 }}
                whileInView={{ strokeDashoffset: 44 }}
                viewport={{ once: true }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <strong>
              86<span>%</span>
            </strong>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-m-ink-muted">
              CS201
            </p>
            <p className="mt-1 text-lg font-semibold">
              Data
              <br />
              Structures
            </p>
            <p className="mt-2 text-xs text-m-mint-deep">
              You&rsquo;re on track.
            </p>
          </div>
        </div>
        <div className="mt-6 space-y-4 border-t border-m-line pt-5">
          {[
            { name: "Operating Systems", rate: "79%", width: "79%" },
            { name: "Mathematics III", rate: "67%", width: "67%" },
          ].map((item, i) => (
            <div key={item.name}>
              <div className="mb-2 flex justify-between gap-2 text-xs">
                <span>{item.name}</span>
                <span className="font-mono">{item.rate}</span>
              </div>
              <div className="h-1 bg-m-line">
                <motion.div
                  className={i ? "h-full bg-m-coral" : "h-full bg-m-mint"}
                  initial={reduce ? false : { width: 0 }}
                  whileInView={{ width: item.width }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: i * 0.15 }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 font-mono text-[9px] uppercase tracking-wider text-m-ink-muted">
          Sample semester / 75% requirement
        </p>
      </ScrollLayer>
      <motion.div
        className="attendance-note"
        animate={reduce ? undefined : { y: [0, -7, 0], rotate: [-5, -3, -5] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="mb-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-current">
          <Check className="h-4 w-4" aria-hidden />
        </span>
        <strong>3</strong>
        <span>
          classes to spare.
          <br />
          Make the most of them.
        </span>
      </motion.div>
    </div>
  )
}

export function KineticStatement() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const x = useTransform(scrollYProgress, [0, 1], ["5%", "-5%"])
  return (
    <div ref={ref} className="kinetic-statement">
      <p className="mb-5 font-mono text-[10px] uppercase tracking-[0.2em] text-m-ink-muted">
        Built for everything between lectures.
      </p>
      <motion.p style={reduce ? undefined : { x }} className="kinetic-type">
        Less chaos. <em>More college.</em>
      </motion.p>
      <div className="mt-8 flex items-center justify-center gap-4 text-xs text-m-ink-muted">
        <span>Attendance</span>
        <span aria-hidden>/</span>
        <span>Planning</span>
        <span aria-hidden>/</span>
        <span>Study</span>
      </div>
    </div>
  )
}
