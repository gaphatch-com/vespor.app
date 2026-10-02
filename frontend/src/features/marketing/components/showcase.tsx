import { CloudOff, RefreshCw } from "lucide-react"
import { IPhone, type ScreenName } from "@/features/marketing/components/iphone"
import { cn } from "@/lib/utils"

/** The top of a real app screen on an iPhone 17 Pro Max, cropped by its card. */
export function ScreenCrop({
  screen,
  className,
  position = "top",
  finish = "silver",
}: {
  screen: ScreenName
  className?: string
  position?: "top" | "center"
  finish?: "silver" | "orange" | "blue"
}) {
  // The whole iPhone 17 Pro Max is drawn and the card crops it, so the band,
  // Dynamic Island and buttons match the full phones elsewhere on the page.
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        className={cn(
          "px-[2%] pt-[1.5%]",
          position === "center" && "-translate-y-[28%]"
        )}
      >
        <IPhone screen={screen} finish={finish} className="w-full" />
      </div>
    </div>
  )
}

/** "Works offline": a queued mark syncing. Decorative. */
export function OfflineMock() {
  return (
    <div aria-hidden className="space-y-2">
      <div className="flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold text-m-ink shadow-sm">
        <CloudOff className="h-4 w-4 text-m-ink-muted" /> Marked present,
        offline
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 text-sm font-bold text-m-mint-deep shadow-sm">
        <RefreshCw className="h-4 w-4 animate-spin [animation-duration:2.5s] motion-reduce:animate-none" />{" "}
        Synced when you&rsquo;re back
      </div>
    </div>
  )
}
