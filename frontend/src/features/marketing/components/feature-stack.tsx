"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion"
import { cn } from "@/lib/utils"

export type StackItem = {
  id: string
  tint: string
  copy: ReactNode
  visual: ReactNode
  flip?: boolean
}

function useWide() {
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (min-height: 820px)")
    const update = () => setWide(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  return wide
}

/**
 * Feature cards that stack as you scroll: each one pins near the top, the
 * next slides up over it, and the ones behind shrink back and dim. The phone
 * in each card rises into place as its card arrives. On small screens, short
 * windows and with reduced motion, the cards are a plain list.
 */
const SPRING = { stiffness: 140, damping: 30, mass: 0.35, restDelta: 0.0005 }

export function FeatureStack({ items }: { items: StackItem[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const wide = useWide()
  const stacked = wide && !reduce
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  })
  // A spring between the wheel and the motion, so it glides, not ticks.
  const smooth = useSpring(scrollYProgress, SPRING)

  return (
    <div ref={ref} className="relative">
      {items.map((item, i) => (
        <StackCard
          key={item.id}
          item={item}
          index={i}
          total={items.length}
          progress={smooth}
          stacked={stacked}
        />
      ))}
    </div>
  )
}

function StackCard({
  item,
  index,
  total,
  progress,
  stacked,
}: {
  item: StackItem
  index: number
  total: number
  progress: MotionValue<number>
  stacked: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  // Shrinks from the moment it pins until the stack ends; earlier cards end
  // smaller, so the pile reads as depth.
  const start = index / total
  const endScale = 1 - (total - 1 - index) * 0.045
  const scale = useTransform(progress, [start, 1], [1, endScale])
  const dim = useTransform(
    progress,
    [start, Math.min(1, start + 1 / total)],
    [0, index === total - 1 ? 0 : 0.12]
  )

  // The card's own arrival: the phone rises and settles.
  const { scrollYProgress: arriveRaw } = useScroll({
    target: ref,
    offset: ["start end", "start 30%"],
  })
  const arrive = useSpring(arriveRaw, SPRING)
  const phoneY = useTransform(arrive, [0, 1], [140, 0])
  const phoneScale = useTransform(arrive, [0, 1], [0.9, 1])
  const phoneRotate = useTransform(arrive, [0, 1], [item.flip ? -6 : 6, 0])
  const copyY = useTransform(arrive, [0.1, 1], [48, 0])
  const copyOpacity = useTransform(arrive, [0.1, 0.7], [0, 1])

  return (
    <section
      id={item.id}
      ref={ref}
      // Pinned just under the header, each a little lower than the last, so
      // the edges of the cards behind show as a stack.
      className={cn(
        "scroll-mt-20 px-4 py-6 sm:px-6",
        stacked && "sticky pb-[14vh] pt-0"
      )}
      style={stacked ? { top: `${88 + index * 14}px` } : undefined}
    >
      <motion.div
        style={stacked ? { scale } : undefined}
        className={cn(
          "relative mx-auto grid w-full max-w-6xl origin-top items-center will-change-transform gap-10 overflow-hidden rounded-[40px] bg-gradient-to-br to-white p-8 ring-1 ring-m-line sm:p-12 lg:grid-cols-2",
          stacked && "shadow-[0_-24px_60px_-30px_rgba(18,38,30,0.35)]",
          item.tint
        )}
      >
        <motion.div
          className={cn(item.flip && "lg:order-2")}
          style={stacked ? { y: copyY, opacity: copyOpacity } : undefined}
        >
          {item.copy}
        </motion.div>
        <motion.div
          className={cn("flex justify-center", item.flip && "lg:order-1")}
          style={
            stacked
              ? { y: phoneY, scale: phoneScale, rotate: phoneRotate }
              : undefined
          }
        >
          {item.visual}
        </motion.div>
        {stacked && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[40px] bg-m-ink"
            style={{ opacity: dim }}
          />
        )}
      </motion.div>
    </section>
  )
}
