import Image from "next/image"
import { cn } from "@/lib/utils"

/** Real Vespor widgets, rendered by the iOS app's widget views from the demo
 *  account and exported at 3×. Sizes are iPhone 17 Pro Max points. */
const WIDGETS = {
  "next-small": { w: 170, h: 170, alt: "Next class widget: in class, Mathematics III in LH-1, 40 minutes left" },
  "next-medium": { w: 364, h: 170, alt: "Next class widget, medium: Mathematics III in class with a countdown, beside today's four classes" },
  "attendance-small": { w: 170, h: 170, alt: "Attendance widget: Mathematics III at 67%, below requirement" },
  "attendance-medium": { w: 364, h: 170, alt: "Attendance widget: rings for Mathematics III at 67%, DBMS at 75% and Data Structures at 86%" },
  "due-small": { w: 170, h: 170, alt: "Due soon widget: two tasks, one overdue and one due in four hours" },
  "due-medium": { w: 364, h: 170, alt: "Due soon widget, medium: the overdue tutorial sheet and the lab record due in four hours" },
  "day-large": { w: 364, h: 382, alt: "My day widget: Thursday's timetable with Mathematics III in progress, an attendance ring and an overdue task" },
  "lock-widgets": { w: 364, h: 144, alt: "Lock screen widgets: a ring filling as the class runs, now Mathematics III with 40 minutes left, and an inline line" },
} as const

export type WidgetName = keyof typeof WIDGETS

export function WidgetImage({ name, className, scale = 1 }: { name: WidgetName; className?: string; scale?: number }) {
  const w = WIDGETS[name]
  return (
    <Image
      src={`/app-screens/widgets/${name}.webp`}
      alt={w.alt}
      width={Math.round(w.w * scale)}
      height={Math.round(w.h * scale)}
      className={cn("h-auto rounded-[22px] shadow-[0_22px_44px_-22px_rgba(18,38,30,0.45)]", className)}
    />
  )
}
