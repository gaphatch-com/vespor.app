"use client"

import { Menu } from "lucide-react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useAppStore } from "@/store/app-store"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
import { StatusLamp } from "@/components/control/status-lamp"
import { navItems } from "@/lib/nav"

export function TopBar() {
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const pathname = usePathname()

  // Current section, most-specific match (so /ai/chat → "Ask Vespor").
  const section = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce<(typeof navItems)[number] | null>(
      (best, i) => (!best || i.href.length > best.href.length ? i : best),
      null
    )

  return (
    <header className="glass safe-top sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open menu"
        onClick={toggleSidebar}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Console breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <span className="label-mono hidden text-primary sm:inline">VESPOR</span>
        <span aria-hidden className="hidden text-border sm:inline">
          /
        </span>
        <span className="readout truncate text-sm font-semibold uppercase tracking-wide text-foreground">
          {section?.label ?? "Home"}
        </span>
      </div>

      <div className="flex-1" />

      <StatusLamp tone="live" label="LIVE" className="hidden sm:inline-flex" />
      <ThemeToggle />
      <UserMenu />
    </header>
  )
}
