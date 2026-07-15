"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems, navGroupOrder } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { Logo } from "@/components/brand/logo"
import { StatusLamp } from "@/components/control/status-lamp"

// Shared nav for the desktop rail + mobile sheet, styled as an instrument
// channel list: mono group headers, a two-digit channel index per row, and a
// phosphor left-edge bar + teal icon on the active channel.
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  // Highlight only the most specific matching route.
  const activeHref = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  // Running channel index across the whole list (01…NN).
  const indexOf = new Map(navItems.map((item, i) => [item.href, i + 1]))

  return (
    <nav className="flex flex-col gap-5 px-2">
      {navGroupOrder.map((group) => {
        const items = navItems.filter((i) => i.group === group)
        if (items.length === 0) return null
        return (
          <div key={group} className="flex flex-col gap-0.5">
            <p className="label-mono px-3 pb-1.5">{group}</p>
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
                    "group relative flex items-center gap-2.5 rounded px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary"
                      style={{ boxShadow: "0 0 8px hsl(var(--primary))" }}
                    />
                  ) : null}
                  <span
                    className={cn(
                      "readout w-5 shrink-0 text-[10px]",
                      active
                        ? "text-primary"
                        : "text-muted-foreground/45 group-hover:text-muted-foreground"
                    )}
                  >
                    {String(indexOf.get(item.href)).padStart(2, "0")}
                  </span>
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0 transition-colors",
                      active ? "text-primary" : ""
                    )}
                  />
                  <span className="font-medium">{item.label}</span>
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
    <div className="flex flex-col gap-2 border-b border-border px-4 py-4">
      <Link href="/dashboard" className="flex items-center gap-2">
        <Logo size={28} />
        <span className="font-display text-sm font-bold tracking-tight text-foreground">
          VESPOR
        </span>
      </Link>
      <StatusLamp tone="live" label="SYS ONLINE" />
    </div>
  )
}
