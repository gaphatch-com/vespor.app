"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems, navGroupOrder } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/brand/logo"

// Shared nav list used by both the desktop sidebar and the mobile sheet.
// Calm grouped list — a soft coral-tinted pill marks the active page.
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  // Highlight only the most specific matching route (so /ai/chat lights up
  // "Ask Vespor", not also "AI Tools" at /ai).
  const activeHref = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  return (
    <nav className="flex flex-col gap-5 px-3">
      {navGroupOrder.map((group) => {
        const items = navItems.filter((i) => i.group === group)
        if (items.length === 0) return null
        return (
          <div key={group} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground/60">
              {group}
            </p>
            {items.map((item) => {
              const active = item.href === activeHref
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] transition-colors",
                      active ? "text-primary" : ""
                    )}
                  />
                  {item.label}
                </Link>
              )
            })}
          </div>
        )
      })}
    </nav>
  )
}

export function SidebarBrand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 px-5 py-4">
      <Logo size={30} />
    </Link>
  )
}
