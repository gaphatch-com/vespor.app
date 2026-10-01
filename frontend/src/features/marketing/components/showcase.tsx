import Image from "next/image"
import { CheckCircle2, CloudOff, RefreshCw } from "lucide-react"
import { SCREENS, type ScreenName } from "@/features/marketing/components/iphone"
import { cn } from "@/lib/utils"

/** The top of a real app screen in a rounded window, for bento cards. */
export function ScreenCrop({
  screen,
  className,
  position = "top",
}: {
  screen: ScreenName
  className?: string
  position?: "top" | "center"
}) {
  const s = SCREENS[screen]
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-t-[28px] border-x-[6px] border-t-[6px] border-[#0b0c0d] bg-m-bg shadow-[0_-10px_30px_-18px_rgba(18,38,30,0.5)]",
        className
      )}
    >
      <Image
        src={s.src}
        alt={s.alt}
        fill
        sizes="(min-width: 1024px) 360px, 80vw"
        className={cn("object-cover", position === "top" ? "object-top" : "object-center")}
      />
    </div>
  )
}

/** A home-screen widget: next class and a margin. Illustrative (widgets
 *  arrive with the next app release). */
export function WidgetMock({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Home-screen widget showing the next class, Mathematics III at 12:00 in LH-1, and 1 class to spare in Data Structures"
      className={cn("w-44 rounded-[30px] bg-white p-4 shadow-[0_20px_40px_-20px_rgba(18,38,30,0.45)] ring-1 ring-m-line", className)}
    >
      <div aria-hidden>
        <p className="text-[11px] font-black tracking-wide text-m-mint-deep">NEXT · 12:00</p>
        <p className="mt-1 text-lg font-black leading-tight text-m-ink">Mathematics III</p>
        <p className="text-xs text-m-ink-muted">LH-1</p>
        <div className="mt-3 flex items-center gap-1.5 rounded-full bg-m-mint/15 px-2 py-1 text-[11px] font-bold text-m-mint-deep">
          <CheckCircle2 className="h-3.5 w-3.5" /> 1 to spare in DS
        </div>
      </div>
    </div>
  )
}

/** "Works offline": a queued mark syncing. Decorative. */
export function OfflineMock() {
  return (
    <div aria-hidden className="space-y-2">
      <div className="flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold text-m-ink shadow-sm">
        <CloudOff className="h-4 w-4 text-m-ink-muted" /> Marked present, offline
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold text-m-mint-deep shadow-sm">
        <RefreshCw className="h-4 w-4 animate-spin [animation-duration:2.5s] motion-reduce:animate-none" /> Synced when you&rsquo;re back
      </div>
    </div>
  )
}
