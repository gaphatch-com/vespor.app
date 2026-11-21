"use client"

import { useRef } from "react"
import { usePathname } from "next/navigation"
import { useInView } from "framer-motion"

export function FooterWordmark() {
  return usePathname() === "/" ? <AnimatedWordmark /> : null
}

function AnimatedWordmark() {
  const ref = useRef<HTMLDivElement>(null)
  const visible = useInView(ref, { amount: 0.2 })

  return (
    <div ref={ref} className="footer-wordmark" aria-hidden="true">
      {Array.from("Vespor", (letter, index) => (
        <span
          key={letter}
          className="inline-block motion-safe:data-[visible=true]:transition-transform motion-safe:data-[visible=true]:duration-500 motion-safe:data-[visible=true]:ease-out motion-safe:data-[visible=false]:translate-y-full"
          data-visible={visible}
          style={{ transitionDelay: visible ? `${index * 85}ms` : undefined }}
        >
          {letter}
        </span>
      ))}
    </div>
  )
}
