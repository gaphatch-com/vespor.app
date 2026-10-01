import Image from "next/image"
import { CloudOff, RefreshCw } from "lucide-react"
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
