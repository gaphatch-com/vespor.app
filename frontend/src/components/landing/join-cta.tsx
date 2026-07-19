"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  useReducedMotion,
} from "framer-motion"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const POLL_MS = 10_000

/** The count, comma-formatted, counting up whenever the value changes. */
function BigCount({ value }: { value: number }) {
  const reduce = useReducedMotion()
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) =>
    Math.round(v).toLocaleString("en-US")
  )

  useEffect(() => {
    if (reduce) {
      mv.set(value)
      return
    }
    const controls = animate(mv, value, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
    })
    return controls.stop
  }, [value, reduce, mv])

  return <motion.span>{text}</motion.span>
}

/**
 * The kinso-style closing statement, live:
 *
 *   Join
 *   9,269
 *   others on the waitlist.
 *   [Join now]
 *
 * Polls the public count every 30s so the number climbs while the page is
 * open. Falls back to a plain headline until the count loads.
 */
export function JoinCta({
  ctaHref,
  ctaLabel = "Join now",
  showButton = true,
  className,
}: {
  ctaHref?: string
  ctaLabel?: string
  showButton?: boolean
  className?: string
}) {
  const reduce = useReducedMotion()
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await fetch("/api/waitlist")
        if (!res.ok) return
        const data = (await res.json()) as { count?: number }
        if (!cancelled && typeof data.count === "number") setCount(data.count)
      } catch {
        // count is decoration — fail silent
      }
    }

    load()
    const id = setInterval(load, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  return (
    <div className={cn("text-center", className)}>
      {count !== null ? (
        <h2 className="font-display font-semibold tracking-tight text-foreground">
          <span className="block text-2xl sm:text-3xl">Join</span>
          <motion.span
            className="readout text-kinso-accent block py-1 text-6xl leading-none sm:text-7xl"
            animate={
              reduce ? undefined : { opacity: [1, 0.82, 1], scale: [1, 1.015, 1] }
            }
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <BigCount value={count} />
          </motion.span>
          <span className="block text-2xl sm:text-3xl">
            others on the waitlist.
          </span>
        </h2>
      ) : (
        <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Join the waitlist.
        </h2>
      )}
      {showButton && ctaHref ? (
        <Button asChild size="lg" className="mt-8">
          <Link href={ctaHref}>
            {ctaLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
