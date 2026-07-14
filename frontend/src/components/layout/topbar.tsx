"use client"

import { Menu } from "lucide-react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useAppStore } from "@/store/app-store"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { UserMenu } from "@/components/layout/user-menu"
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
    <header className="glass safe-top sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-border px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open menu"
        onClick={toggleSidebar}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <span className="font-display text-base font-semibold tracking-tight text-foreground">
        {section?.label ?? "Home"}
      </span>

      <div className="flex-1" />

      <ThemeToggle />
      <UserMenu />
    </header>
  )
}
