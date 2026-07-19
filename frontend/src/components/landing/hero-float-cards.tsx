"use client"

import { useEffect, useRef } from "react"

/**
 * The hero's two floating attendance cards. Two layers of motion, matching the
 * design file:
 *   - outer wrapper: mouse parallax across the viewport (the cards drift in
 *     opposite directions as the pointer moves)
 *   - inner card: a slow `floaty` bob that keeps its own tilt (--rot)
 *
 * Parallax is skipped for reduced-motion users and on coarse pointers (touch),
 * where there is no pointer to follow.
 */
export function HeroFloatCards() {
  const f1 = useRef<HTMLDivElement>(null)
  const f2 = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const coarse = window.matchMedia("(pointer: coarse)").matches
    if (reduce || coarse) return

    const onMove = (e: MouseEvent) => {
      const dx = e.clientX / window.innerWidth - 0.5
      const dy = e.clientY / window.innerHeight - 0.5
      if (f1.current) {
        f1.current.style.transform = `translate3d(${dx * -26}px, ${dy * -18}px, 0)`
      }
      if (f2.current) {
        f2.current.style.transform = `translate3d(${dx * 20}px, ${dy * 14}px, 0)`
      }
    }

    window.addEventListener("mousemove", onMove)
    return () => window.removeEventListener("mousemove", onMove)
  }, [])

  return (
    <div className="relative hidden h-[420px] lg:block">
      {/* ambient ring */}
      <div
        aria-hidden
        className="v2-spin-slow pointer-events-none absolute -right-40 top-[12%] h-[560px] w-[560px] rounded-full border border-foreground/[0.07]"
      />

      <div
        ref={f1}
        className="pointer-events-none absolute right-4 top-[6%] z-[2] will-change-transform"
      >
        <div className="v2-floaty" style={{ ["--rot" as string]: "4deg" }}>
          <StatCard
            label="Maths III · today 9am"
            pct="73%"
            pctClass="text-v2-gold"
            note="attend this one."
          />
        </div>
      </div>

      <div
        ref={f2}
        className="pointer-events-none absolute right-10 top-[42%] z-[2] will-change-transform"
      >
        <div className="v2-floaty-alt" style={{ ["--rot" as string]: "-3deg" }}>
          <StatCard
            label="Data structures"
            pct="81%"
            pctClass="text-primary"
            note="skip 2, you're fine."
          />
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  pct,
  pctClass,
  note,
}: {
  label: string
  pct: string
  pctClass: string
  note: string
}) {
  return (
    <div className="w-64 rounded-2xl border border-border bg-card/90 p-4 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 flex items-baseline gap-2">
        <span className={`font-display text-3xl font-extrabold ${pctClass}`}>
          {pct}
        </span>
        <span className="text-sm text-muted-foreground">{note}</span>
      </p>
    </div>
  )
}
