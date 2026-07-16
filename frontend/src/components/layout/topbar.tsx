"use client"

import { Menu, PanelLeft, PanelLeftClose } from "lucide-react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useAppStore } from "@/store/app-store"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
import { navItems } from "@/lib/nav"

export function TopBar() {
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const sidebarHidden = useAppStore((s) => s.sidebarHidden)
  const toggleSidebarHidden = useAppStore((s) => s.toggleSidebarHidden)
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

      {/* Desktop: hide/show the sidebar rail (preference persists) */}
      <Button
        variant="ghost"
        size="icon"
        className="hidden md:inline-flex"
        aria-label={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
        title={sidebarHidden ? "Show sidebar" : "Hide sidebar"}
        onClick={toggleSidebarHidden}
      >
        {sidebarHidden ? (
          <PanelLeft className="h-4 w-4" />
        ) : (
          <PanelLeftClose className="h-4 w-4" />
        )}
      </Button>

      <span className="truncate text-sm font-medium text-foreground">
        {section?.label ?? "Home"}
      </span>

      <div className="flex-1" />

      <ThemeToggle />
      <UserMenu />
    </header>
  )
}
