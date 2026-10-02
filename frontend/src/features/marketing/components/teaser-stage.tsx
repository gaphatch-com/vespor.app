"use client"

import Image from "next/image"
import { useEffect } from "react"
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion"
import { Bell, CalendarDays, Lock, Sparkles, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * The teaser's 3D stage: a phone whose screen is a heavily blurred glimpse
 * of the real app, with hint cards orbiting it in depth. The scene turns
 * toward the pointer and drifts on its own; reduced motion keeps it still.
 */
export function TeaserStage() {
  const reduce = useReducedMotion()
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const drift = useMotionValue(0)
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [14, -14]), { stiffness: 90, damping: 18 })
  const ryPointer = useSpring(useTransform(px, [-0.5, 0.5], [-22, 22]), { stiffness: 90, damping: 18 })
  const ry = useTransform([ryPointer, drift], ([a, b]) => (a as number) + (b as number))
  const transform = useMotionTemplate`rotateX(${rx}deg) rotateY(${ry}deg)`

  useEffect(() => {
    if (reduce) return
    const controls = animate(drift, [-10, 10], {
      duration: 7,
      repeat: Infinity,
      repeatType: "mirror",
      ease: "easeInOut",
    })
    return () => controls.stop()
  }, [drift, reduce])

  return (
    <div
      className="relative mx-auto h-[520px] w-full max-w-[720px] [perspective:1400px] sm:h-[600px]"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return
        const r = e.currentTarget.getBoundingClientRect()
        px.set((e.clientX - r.left) / r.width - 0.5)
        py.set((e.clientY - r.top) / r.height - 0.5)
      }}
      onPointerLeave={() => {
        px.set(0)
        py.set(0)
      }}
    >
      <motion.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        style={reduce ? undefined : { transform }}
      >
        {/* glow floor */}
        <div
          aria-hidden
          className="absolute left-1/2 top-[55%] h-64 w-[90%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(var(--m-mint)/0.4),transparent)] [transform:translateZ(-120px)_rotateX(70deg)]"
        />

        {/* the locked phone */}
        <div className="absolute left-1/2 top-1/2 [transform-style:preserve-3d] [transform:translate(-50%,-50%)]">
          <LockedPhone />
        </div>

        {/* orbiting hint cards */}
        <HintCard icon={CalendarDays} label="Your day" className="-left-[2%] top-[8%] sm:left-[6%] sm:top-[14%]" z={140} delay={0.2} tint="from-[#fff6d6] to-[#ffe7a3]" />
        <HintCard icon={TrendingUp} label="Your progress" className="-right-[2%] top-[24%] sm:right-[4%] sm:top-[20%]" z={90} delay={0.5} tint="from-[#e6f6fd] to-[#cdeefb]" />
        <HintCard icon={Bell} label="Right on time" className="-left-[2%] bottom-[4%] sm:bottom-[16%] sm:left-[8%]" z={60} delay={0.8} tint="from-[#e3f7ec] to-[#c8f0dc]" />
        <HintCard icon={Sparkles} label="A little magic" className="-right-[2%] bottom-[14%] sm:bottom-[10%] sm:right-[10%]" z={170} delay={1.1} tint="from-[#f3ecff] to-[#e4d8ff]" />
      </motion.div>
    </div>
  )
}

/**
 * An iPhone 15 Pro Max to scale: body 76.7 × 159.9 mm, a 1290 × 2796 display
 * behind a thin black border, natural titanium band, Dynamic Island 126 ×
 * 37 pt, the Action button and volume buttons on the left and the side
 * button on the right. Its screen is a heavily blurred glimpse of the app.
 */
function LockedPhone() {
  const band = "bg-gradient-to-br from-[#d8d4cc] via-[#9b968e] to-[#cfcac1]"
  const button = "bg-gradient-to-b from-[#bdb8af] to-[#8f8a82]"
  return (
    <div
      role="img"
      aria-label="An iPhone with Vespor's screen blurred and locked: a sneak peek at launch"
      className="relative aspect-[76.7/159.9] w-[240px] sm:w-[280px]"
    >
      {/* Action button, volume up, volume down (left); side button (right) */}
      <span aria-hidden className={`absolute -left-[1.4%] top-[16.5%] h-[3.6%] w-[2.2%] rounded-l-[3px] ${button}`} />
      <span aria-hidden className={`absolute -left-[1.4%] top-[23.5%] h-[6.4%] w-[2.2%] rounded-l-[3px] ${button}`} />
      <span aria-hidden className={`absolute -left-[1.4%] top-[31.3%] h-[6.4%] w-[2.2%] rounded-l-[3px] ${button}`} />
      <span aria-hidden className={`absolute -right-[1.4%] top-[25%] h-[10.2%] w-[2.2%] rounded-r-[3px] ${button}`} />

      {/* titanium band */}
      <div
        className={`absolute inset-0 rounded-[16.4%/7.9%] p-[1.15%] shadow-[0_32px_48px_-24px_rgba(18,38,30,0.5),inset_0_0_0_1px_rgba(255,255,255,0.35)] ${band}`}
      >
        {/* black border around the display */}
        <div className="relative h-full w-full rounded-[15.4%/7.4%] bg-[#0a0a0b] p-[2.2%]">
          <div aria-hidden className="relative h-full w-full overflow-hidden rounded-[13.4%/6.2%] bg-m-bg">
            {/* Blurred ahead of time: a live CSS blur inside the drifting 3D
                scene was re-rendered every frame. */}
            <Image
              src="/app-screens/today-blurred.webp"
              alt=""
              fill
              sizes="280px"
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-white/5 to-white/30" />
            {/* status bar */}
            <div className="absolute inset-x-[8%] top-[1.6%] flex items-center justify-between text-[10px] font-bold text-m-ink sm:text-[11px]">
              <span>9:41</span>
              <span className="flex items-center gap-1">
                <span className="h-[7px] w-[14px] rounded-[2px] border border-m-ink/80" />
              </span>
            </div>
            {/* Dynamic Island */}
            <span className="absolute left-1/2 top-[1.18%] h-[3.97%] w-[29.3%] -translate-x-1/2 rounded-full bg-black" />
            {/* home indicator */}
            <span className="absolute bottom-[0.9%] left-1/2 h-[0.55%] w-[33%] -translate-x-1/2 rounded-full bg-m-ink/70" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 shadow-lg">
                <Lock className="h-6 w-6 text-m-ink" />
              </span>
              <span className="rounded-full bg-white/90 px-4 py-1.5 text-sm font-black text-m-ink shadow">
                Sneak peek at launch
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function HintCard({
  icon: Icon,
  label,
  className,
  z,
  delay,
  tint,
}: {
  icon: typeof Bell
  label: string
  className: string
  z: number
  delay: number
  tint: string
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={cn("absolute [transform-style:preserve-3d]", className)}
      style={{ transform: `translateZ(${z}px)` }}
      initial={reduce ? false : { opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 160, damping: 16 }}
    >
      <motion.div
        animate={reduce ? undefined : { y: [0, -12, 0] }}
        transition={{ duration: 5 + delay * 2, repeat: Infinity, ease: "easeInOut" }}
        className={cn(
          "w-28 rounded-2xl border border-white/80 bg-gradient-to-br p-3 shadow-[0_24px_40px_-20px_rgba(18,38,30,0.45)] sm:w-44 sm:rounded-3xl sm:p-4",
          tint
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/80 shadow-sm sm:h-10 sm:w-10 sm:rounded-2xl">
          <Icon className="h-4 w-4 text-m-ink sm:h-5 sm:w-5" aria-hidden />
        </span>
        <p className="mt-2 text-xs font-black text-m-ink sm:mt-3 sm:text-sm">{label}</p>
        {/* redacted lines: there is more, but not yet */}
        <div aria-hidden className="mt-2 space-y-1.5">
          <div className="h-2 w-[85%] rounded-full bg-m-ink/15" />
          <div className="h-2 w-[60%] rounded-full bg-m-ink/10" />
        </div>
      </motion.div>
    </motion.div>
  )
}
