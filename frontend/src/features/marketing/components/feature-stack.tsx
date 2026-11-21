"use client"

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Float, Reveal } from "./motion"

export type StackItem = {
  id: string
  tint: string
  copy: ReactNode
  visual: ReactNode
}

export function FeatureStack({ items }: { items: StackItem[] }) {
  const stack = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!stack.current || typeof ResizeObserver === "undefined") return

    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const card = target as HTMLElement
        card.style.setProperty("--stack-card-height", `${card.offsetHeight}px`)
      }
    })

    Array.from(stack.current.children).forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={stack}
      className="isolate mx-auto max-w-6xl space-y-5 px-4 sm:px-6 lg:space-y-10"
    >
      {items.map(({ id, tint, copy, visual }, index) => (
        <section
          key={id}
          id={id}
          className="feature-stack-card relative scroll-mt-24"
          style={{ "--stack-top": `${80 + index * 8}px` } as CSSProperties}
        >
          <Reveal
            y={24}
            className="grid overflow-hidden rounded-[20px] border border-m-line bg-m-surface lg:grid-cols-2"
          >
            <div className="min-w-0 self-center p-6 sm:p-9">{copy}</div>
            <div
              className={cn(
                "flex min-w-0 items-center justify-center bg-gradient-to-br to-m-bg px-4 py-9 sm:px-6",
                tint
              )}
            >
              <Float
                className="flex w-full justify-center"
                distance={5}
                duration={8}
              >
                {visual}
              </Float>
            </div>
          </Reveal>
        </section>
      ))}
    </div>
  )
}
