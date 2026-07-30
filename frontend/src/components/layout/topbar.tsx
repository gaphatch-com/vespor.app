"use client"

import { Search } from "lucide-react"
import { usePathname } from "next/navigation"
import { openCommandPalette } from "@/components/shared/command-palette"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
import { activeDestination } from "@/lib/nav"

export function TopBar() {
  const pathname = usePathname()

  // Most-specific known destination, so /ai/chat reads "Ask Vespor" rather
  // than "Study". There is no hamburger: mobile navigates via BottomNav.
  const section = activeDestination(pathname)

  return (
    <header className="glass safe-top sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border px-4 md:px-6">
      <span className="truncate text-sm font-medium text-foreground">
        {section?.label ?? "Vespor"}
      </span>

      <div className="flex-1" />

      {/* Desktop: a real search affordance, so the shortcut is discoverable
          rather than folklore. Mobile gets the icon only — no room, and no
          keyboard to press ⌘K on. */}
      <button
        onClick={openCommandPalette}
        aria-label="Search"
        className="flex h-8 items-center gap-2 rounded-md border border-border bg-card px-2 text-muted-foreground transition-colors [transition-duration:var(--dur-fast)] [transition-timing-function:var(--ease-out)] hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
      >
        <Search className="h-4 w-4" />
        <span className="hidden text-xs sm:inline">Search</span>
        <kbd className="hidden rounded border border-border px-1 text-[10px] tabular-nums md:inline">
          ⌘K
        </kbd>
      </button>

      <ThemeToggle />
      <UserMenu />
    </header>
  )
}
