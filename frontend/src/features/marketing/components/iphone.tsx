import type { ReactNode } from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"

/** Real screens from the Vespor iOS app, captured on the iPhone 17 Pro Max
 *  simulator (1320×2868, light mode, demo account). */
export const SCREENS = {
  today: {
    src: "/app-screens/today-iram.webp",
    alt: "Vespor's Today screen: a greeting for Iram, one class to catch up on, today's classes with Present and Absent buttons, and the next class highlighted",
  },
  subjects: {
    src: "/app-screens/subjects.webp",
    alt: "The Subjects tab: each subject with an attendance ring and a status, such as 85.71% on track or 66.67% below requirement",
  },
  subject: {
    src: "/app-screens/subject.webp",
    alt: "Mathematics III attendance: 66.67%, below requirement, attend 2 in a row to recover, with a what-if-I-skip stepper",
  },
  catchup: {
    src: "/app-screens/catchup.webp",
    alt: "The catch-up sheet: an unmarked Computer Networks class with Present, Absent and Cancelled buttons",
  },
  lockscreen: {
    src: "/app-screens/lockscreen.webp",
    alt: "The lock screen with a Vespor Live Activity: in class now, Mathematics III, 12:00 to 13:00 in LH-1, ends in 37 minutes, and a classes-left widget",
  },
  homescreen: {
    src: "/app-screens/homescreen.webp",
    alt: "The home screen with Vespor widgets: Mathematics III in class with a 40-minute countdown and the day's timetable, and two tasks due soon",
  },
  tasks: {
    src: "/app-screens/tasks.webp",
    alt: "The Tasks screen: an overdue tutorial sheet, a lab record due today, and upcoming assignments with their subjects",
  },
} as const

export type ScreenName = keyof typeof SCREENS

/**
 * An iPhone 17 Pro Max drawn in CSS around a real app screenshot. Proportions
 * follow the device: a 1320×2868 display, a thin black border, an aluminium
 * band, the Dynamic Island, and the buttons (Action and volume on the left,
 * side button and Camera Control on the right).
 */
export function IPhone({
  screen,
  children,
  label,
  className,
  priority = false,
  finish = "silver",
  live = false,
}: {
  /** A real app screenshot… */
  screen?: ScreenName
  /** …or coded preview content for a screen not in the app yet. */
  children?: ReactNode
  /** Accessible description of `children` content. */
  label?: string
  className?: string
  priority?: boolean
  finish?: "silver" | "orange" | "blue"
  /** `children` is interactive and fills the display edge to edge. */
  live?: boolean
}) {
  const s = screen ? SCREENS[screen] : null
  const band = {
    silver: "from-[#f4f5f7] via-[#c9ccd1] to-[#eef0f2]",
    orange: "from-[#f7a26b] via-[#d9672e] to-[#f39257]",
    blue: "from-[#5d6f8e] via-[#2b3b57] to-[#53647f]",
  }[finish]
  const button = {
    silver: "bg-[#c4c7cc]",
    orange: "bg-[#d9672e]",
    blue: "bg-[#2b3b57]",
  }[finish]

  return (
    <div className={cn("relative aspect-[78/163.4] w-[300px] select-none", className)}>
      {/* buttons, drawn behind the band so only their outer edge shows */}
      <span aria-hidden className={cn("absolute -left-[1.1%] top-[17%] h-[3.6%] w-[2%] rounded-l-sm", button)} />
      <span aria-hidden className={cn("absolute -left-[1.1%] top-[24%] h-[6.2%] w-[2%] rounded-l-sm", button)} />
      <span aria-hidden className={cn("absolute -left-[1.1%] top-[31.5%] h-[6.2%] w-[2%] rounded-l-sm", button)} />
      <span aria-hidden className={cn("absolute -right-[1.1%] top-[25%] h-[9.5%] w-[2%] rounded-r-sm", button)} />
      <span aria-hidden className={cn("absolute -right-[0.8%] top-[57%] h-[6%] w-[1.6%] rounded-r-sm", button)} />

      {/* aluminium band */}
      <div
        className={cn(
          "absolute inset-0 rounded-[15.5%/7.4%] bg-gradient-to-br p-[1.3%] shadow-[0_40px_80px_-30px_rgba(18,38,30,0.45),0_18px_36px_-18px_rgba(18,38,30,0.35)]",
          band
        )}
      >
        {/* black border around the display */}
        <div className="relative h-full w-full rounded-[14.6%/7%] bg-[#0b0c0d] p-[2.6%] ring-1 ring-black/40">
          {/* display */}
          <div className="relative h-full w-full overflow-hidden rounded-[12.8%/5.9%] bg-m-bg">
            {live ? (
              children
            ) : s ? (
              <Image
                src={s.src}
                alt={s.alt}
                fill
                priority={priority}
                sizes="(min-width: 1024px) 320px, 70vw"
                className="object-cover object-top"
              />
            ) : (
              <div role="img" aria-label={label} className="h-full w-full overflow-hidden px-[6%] pt-[17%]">
                <div aria-hidden className="space-y-3">
                  {children}
                </div>
              </div>
            )}
            {/* Dynamic Island */}
            <span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[1.15%] z-20 h-[3.85%] w-[28.6%] -translate-x-1/2 rounded-full bg-black"
            />
            {/* glass sheen */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-tr from-transparent via-transparent to-white/10"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
