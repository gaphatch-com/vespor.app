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

  // Current register section, most-specific match (so /ai/chat → "Ask Vespor").
  const section = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce<(typeof navItems)[number] | null>(
      (best, i) => (!best || i.href.length > best.href.length ? i : best),
      null
    )

  return (
    <header className="glass safe-top sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open menu"
        onClick={toggleSidebar}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
        <span className="text-primary">Register</span>
        <span aria-hidden className="text-border">/</span>
        <span className="text-foreground/80">{section?.label ?? "Home"}</span>
      </div>

      <div className="flex-1" />

      <ThemeToggle />
      <UserMenu />
    </header>
  )
}
