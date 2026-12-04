"use client"

import { useEffect, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import { Lock, MousePointerClick } from "lucide-react"
import { cn } from "@/lib/utils"

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*"

/** Text that decodes from random glyphs into place when it scrolls into view. */
export function DecodeText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: "-80px" })
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(text)

  useEffect(() => {
    if (!inView || reduce) return
    let frame = 0
    const total = 28
    const id = setInterval(() => {
      frame++
      const settled = Math.floor((frame / total) * text.length)
      setShown(
        text
          .split("")
          .map((ch, i) => (ch === " " || i < settled ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join("")
      )
      if (frame >= total) {
        clearInterval(id)
        setShown(text)
      }
    }, 45)
    return () => clearInterval(id)
  }, [inView, reduce, text])

  return (
    <span ref={ref} className={className} aria-label={text}>
      <span aria-hidden>{shown}</span>
    </span>
  )
}

const PEEKS = [
  { front: "Peek #1", hint: "You'll always know if you can skip a class.", tint: "from-[#e3f7ec] to-[#c8f0dc]" },
  { front: "Peek #2", hint: "Your week, sorted before it starts.", tint: "from-[#fff6d6] to-[#ffe7a3]" },
  { front: "Peek #3", hint: "Every deadline, sorted for you.", tint: "from-[#e6f6fd] to-[#cdeefb]" },
]

/** Locked cards that flip to one cryptic hint each. */
export function PeekCards() {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {PEEKS.map((p, i) => (
        <PeekCard key={p.front} {...p} index={i} />
      ))}
    </div>
  )
}

function PeekCard({ front, hint, tint, index }: { front: string; hint: string; tint: string; index: number }) {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()

  return (
    <motion.button
      type="button"
      onClick={() => setOpen((o) => !o)}
      aria-pressed={open}
      aria-label={open ? `${front}: ${hint}` : `${front}. Tap to reveal a hint.`}
      className="group relative h-52 w-full [perspective:1000px]"
      initial={reduce ? false : { opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, type: "spring", stiffness: 200, damping: 20 }}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        animate={{ rotateY: open ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 16 }}
      >
        {/* front: locked */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[28px] border border-m-line bg-white shadow-[0_18px_40px_-26px_rgba(18,38,30,0.45)] [backface-visibility:hidden]">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-m-ink text-white shadow-lg transition-transform group-hover:scale-110">
            <Lock className="h-6 w-6" aria-hidden />
          </span>
          <span className="text-lg font-black text-m-ink">{front}</span>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-m-ink-muted">
            <MousePointerClick className="h-4 w-4" aria-hidden /> Tap to peek
          </span>
        </div>
        {/* back: the hint */}
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center rounded-[28px] bg-gradient-to-br p-6 text-center shadow-[0_18px_40px_-26px_rgba(18,38,30,0.45)] [backface-visibility:hidden] [transform:rotateY(180deg)]",
            tint
          )}
        >
          <span className="text-xs font-black tracking-wide text-m-ink/60">{front.toUpperCase()}</span>
          <span className="mt-2 text-xl font-black text-m-ink text-balance">{hint}</span>
        </div>
      </motion.div>
    </motion.button>
  )
}
