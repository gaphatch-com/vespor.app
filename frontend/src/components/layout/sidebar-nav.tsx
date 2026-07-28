"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { navItems, navGroupOrder } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { LogoMark } from "@/components/brand/logo"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// Shared nav for the desktop rail + mobile sheet.
//
// Expanded: grouped list — the active page gets a soft tinted pill plus a
// short primary bar on the left edge, so the current location reads in the
// periphery without scanning labels. Collapsed: icon tiles with instant
// tooltips; group boundaries become hairlines, because a label with no room
// to say anything is worse than a quiet separator.
export function SidebarNav({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void
  collapsed?: boolean
}) {
  const pathname = usePathname()

  // Highlight only the most specific matching route.
  const activeHref = navItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  if (collapsed) {
    return (
      <TooltipProvider delayDuration={150}>
        <nav
          className="flex flex-col items-center gap-1 px-2"
          aria-label="Main"
        >
          {navGroupOrder.map((group, gi) => {
            const items = navItems.filter((i) => i.group === group)
            if (items.length === 0) return null
            return (
              <div
                key={group}
                className="flex w-full flex-col items-center gap-1"
              >
                {gi > 0 ? (
                  <div aria-hidden className="my-1.5 h-px w-6 bg-border" />
                ) : null}
                {items.map((item) => {
                  const active = item.href === activeHref
                  const Icon = item.icon
                  return (
                    <Tooltip key={item.href}>
                      <TooltipTrigger asChild>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-label={item.label}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active
                              ? "bg-primary/[0.1] text-primary"
                              : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                          )}
                        >
                          <Icon className="h-[18px] w-[18px]" />
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="right" sideOffset={6}>
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  )
                })}
              </div>
            )
          })}
        </nav>
      </TooltipProvider>
    )
  }

  return (
    <nav className="flex flex-col gap-5 px-3" aria-label="Main">
      {navGroupOrder.map((group) => {
        const items = navItems.filter((i) => i.group === group)
        if (items.length === 0) return null
        return (
          <div key={group} className="flex flex-col gap-px">
            <p className="px-3 pb-1.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground/60">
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
                    "relative flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/[0.08] font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  {/* Location bar — the peripheral "you are here", clipped to
                      the pill so it reads as part of it, not a stray tick. */}
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
                    />
                  ) : null}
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

export function SidebarBrand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link
      href="/dashboard"
      aria-label="Vespor — dashboard"
      className={cn(
        "flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        collapsed ? "justify-center px-0 py-5" : "px-6 py-5"
      )}
    >
      <LogoMark size={26} aria-hidden />
      {collapsed ? null : (
        <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
          Vespor
        </span>
      )}
    </Link>
  )
}
