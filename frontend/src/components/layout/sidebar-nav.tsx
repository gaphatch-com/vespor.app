"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { activePrimary, navItems } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { LogoMark } from "@/components/brand/logo"

// Shared nav for the desktop rail.
//
// Six flat destinations, icons and labels always visible — there is no
// collapsed mode and no group headings, because six items need neither. The
// active destination gets a soft tinted pill plus a short primary bar on the
// left edge, so the current location reads in the periphery without scanning
// labels.
//
// Active state comes from activePrimary() and nowhere else: the rail and the
// mobile bottom bar must agree, and they only do that by deriving from the
// same function over the same array.
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const active = activePrimary(pathname)

  return (
    <nav className="flex flex-col gap-px px-3" aria-label="Primary">
      {navItems.map((item) => {
        const isActive = item.href === active?.href
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
              "transition-colors [transition-duration:var(--dur-fast)] [transition-timing-function:var(--ease-out)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-primary/10 font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            )}
          >
            {/* Location bar — the peripheral "you are here", clipped to the
                pill so it reads as part of it, not a stray tick. */}
            {isActive ? (
              <span
                aria-hidden
                className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
              />
            ) : null}
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                isActive ? "text-primary" : "text-muted-foreground/80"
              )}
            />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function SidebarBrand() {
  return (
    <Link
      href="/dashboard"
      aria-label="Vespor — today"
      className="flex items-center gap-2.5 rounded-lg px-6 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <LogoMark size={26} aria-hidden />
      <span className="font-display text-[15px] font-semibold tracking-tight text-foreground">
        Vespor
      </span>
    </Link>
  )
}
