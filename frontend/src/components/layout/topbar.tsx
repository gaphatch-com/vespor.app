"use client"

import { Menu, PanelLeft, PanelLeftClose, Search } from "lucide-react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { openCommandPalette } from "@/components/shared/command-palette"
import { useAppStore } from "@/store/app-store"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
import { navItems } from "@/lib/nav"

export function TopBar() {
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleCollapsed = useAppStore((s) => s.toggleSidebarCollapsed)
  const pathname = usePathname()

  // Current section, most-specific match (so /ai/chat → "Ask Vespor").
  const section = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce<(typeof navItems)[number] | null>(
      (best, i) => (!best || i.href.length > best.href.length ? i : best),
      null
    )

  return (
    <header className="glass safe-top sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border px-4 md:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open menu"
        onClick={toggleSidebar}
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Desktop: collapse/expand the sidebar rail (⌘B, preference persists) */}
      <Button
        variant="ghost"
        size="icon"
        className="hidden md:inline-flex"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={`${collapsed ? "Expand" : "Collapse"} sidebar (⌘B)`}
        onClick={toggleCollapsed}
      >
        {collapsed ? (
          <PanelLeft className="h-4 w-4" />
        ) : (
          <PanelLeftClose className="h-4 w-4" />
        )}
      </Button>

      <span className="truncate text-sm font-medium text-foreground">
        {section?.label ?? "Home"}
      </span>

      <div className="flex-1" />

      {/* Desktop: a real search affordance, so the shortcut is discoverable
          rather than folklore. Mobile gets the icon only — no room, and no
          keyboard to press ⌘K on. */}
      <button
        onClick={openCommandPalette}
        aria-label="Search"
        className="flex h-8 items-center gap-2 rounded-md border border-border bg-card px-2 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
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
