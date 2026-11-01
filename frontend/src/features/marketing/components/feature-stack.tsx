"use client"

import {
  Children,
  Fragment,
  isValidElement,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react"
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion"
import { cn } from "@/lib/utils"

export type StackItem = {
  id: string
  tint: string
  copy: ReactNode
  visual: ReactNode
  flip?: boolean
}

/** CSS owns the sticky layout from first paint. Motion only reveals copy and
 * moves the preview a few pixels; no competing transforms or fading text. */
export function FeatureStack({ items }: { items: StackItem[] }) {
  return (
    <div className="feature-stack relative isolate">
      {items.map((item, index) => (
        <StackCard key={item.id} item={item} index={index} />
      ))}
    </div>
  )
}

function StackCard({ item, index }: { item: StackItem; index: number }) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 })
  const phoneY = useTransform(progress, [0, 1], [12, -12])
  const copyItems = Children.toArray(
    isValidElement(item.copy) && item.copy.type === Fragment
      ? (item.copy.props as { children: ReactNode }).children
      : item.copy
  )

  return (
    <section
      ref={ref}
      id={item.id}
      className="feature-step scroll-mt-24 px-4 py-6 sm:px-6"
      style={
        {
          "--feature-top": `${88 + index * 8}px`,
          zIndex: index + 1,
        } as CSSProperties
      }
    >
      <div className="feature-card relative mx-auto grid w-full max-w-6xl items-center gap-8 overflow-hidden rounded-[20px] border border-m-line bg-m-surface p-6 sm:p-10 lg:grid-cols-2 lg:gap-12 lg:p-12">
        <motion.div
          className={cn("min-w-0", item.flip && "lg:order-2")}
          initial={reduce ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
        >
          {copyItems.map((child, childIndex) => (
            <motion.div
              key={childIndex}
              variants={{
                hidden: { opacity: 0, y: 12 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
                },
              }}
            >
              {child}
            </motion.div>
          ))}
        </motion.div>
        <div
          className={cn(
            "feature-visual min-w-0 rounded-xl bg-gradient-to-br to-m-surface px-4 py-8",
            item.tint,
            item.flip && "lg:order-1"
          )}
        >
          <motion.div
            className="flex w-full min-w-0 justify-center"
            style={reduce ? undefined : { y: phoneY }}
            initial={reduce ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.5 }}
          >
            {item.visual}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
