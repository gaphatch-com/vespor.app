"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems, navGroupOrder } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/brand/logo"

// Shared nav list used by both the desktop sidebar and the mobile sheet.
// Styled as the tabbed index of an academic register: grouped sections, a
// running mono index down the binder, and a coral binding-tab on the open page.
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  // Highlight only the most specific matching route (so /ai/chat lights up
  // "Ask Vespor", not also "AI Tools" at /ai).
  const activeHref = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  // Running index across the whole register (01…10), independent of grouping.
  const indexOf = new Map(navItems.map((item, i) => [item.href, i + 1]))

  return (
    <nav className="flex flex-col gap-5 px-3">
      {navGroupOrder.map((group) => {
        const items = navItems.filter((i) => i.group === group)
        if (items.length === 0) return null
        return (
          <div key={group} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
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
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "register-tab bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[10px] tabular-nums transition-colors",
                      active
                        ? "text-primary"
                        : "text-muted-foreground/50 group-hover:text-muted-foreground"
                    )}
                  >
                    {String(indexOf.get(item.href)).padStart(2, "0")}
                  </span>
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
    <Link href="/dashboard" className="flex flex-col gap-1.5 px-5 py-4">
      <Logo size={34} />
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70">
        Academic register · 2026
      </span>
    </Link>
  )
}
