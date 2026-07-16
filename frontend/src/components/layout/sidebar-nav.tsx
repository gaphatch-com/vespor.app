"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems, navGroupOrder } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { LogoMark } from "@/components/brand/logo"

// Shared nav for the desktop rail + mobile sheet. Quiet grouped list — the
// active page gets a soft tinted pill and a colored icon, nothing else moves.
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  // Highlight only the most specific matching route.
  const activeHref = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  return (
    <nav className="flex flex-col gap-6 px-3">
      {navGroupOrder.map((group) => {
        const items = navItems.filter((i) => i.group === group)
        if (items.length === 0) return null
        return (
          <div key={group} className="flex flex-col gap-px">
            <p className="px-3 pb-1.5 text-[11px] font-medium text-muted-foreground/70">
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
                    "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors duration-150",
                    active
                      ? "bg-primary/[0.08] font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-primary" : "text-muted-foreground/80"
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
    <Link href="/dashboard" className="flex items-center gap-2.5 px-6 py-5">
      <LogoMark size={26} aria-hidden />
      <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
        Vespor
      </span>
    </Link>
  )
}
