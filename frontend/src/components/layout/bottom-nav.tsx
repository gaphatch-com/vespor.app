"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, useReducedMotion, motionSafe } from "@/lib/motion"
import { activePrimary, navItems, type NavItem } from "@/lib/nav"
import { cn } from "@/lib/utils"

// Mobile bottom bar. Renders `navItems` directly — the previous version
// hardcoded its own four slots, which silently desynced from the rail every
// time nav changed. Deriving from the same array is the whole point.
//
// Full-width rather than the old floating capsule: six slots do not fit a
// centred pill at 360px. That also means no raised centre slot, since six has
// no middle. The capsule's raised "Ask Vespor" button is gone with it — AI
// lives under Study and in ⌘K.
export function BottomNav() {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const active = activePrimary(pathname)

  return (
    <nav
      aria-label="Primary"
      className="glass safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-border md:hidden"
    >
      {navItems.map((item) => (
        <NavSlot
          key={item.href}
          item={item}
          active={item.href === active?.href}
          reduceMotion={!!reduceMotion}
        />
      ))}
    </nav>
  )
}

function NavSlot({
  item,
  active,
  reduceMotion,
}: {
  item: NavItem
  active: boolean
  reduceMotion: boolean
}) {
  const Icon = item.icon
  return (
    <motion.div
      {...motionSafe(reduceMotion, { whileTap: { scale: 0.94 } })}
      className="flex-1"
    >
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex flex-col items-center gap-0.5 px-1 py-2",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        )}
      >
        {/* Colour is never the only signal (WCAG 1.4.1) — the active slot also
            carries a tinted pill behind its icon, matching the rail. */}
        <span
          className={cn(
            "flex h-7 w-10 items-center justify-center rounded-lg",
            "transition-colors [transition-duration:var(--dur-fast)] [transition-timing-function:var(--ease-out)]",
            active && "bg-primary/10"
          )}
        >
          <Icon
            className={cn(
              "h-[18px] w-[18px]",
              active ? "text-primary" : "text-muted-foreground"
            )}
          />
        </span>
        <span
          className={cn(
            "text-[10px] font-medium leading-none",
            active ? "text-primary" : "text-muted-foreground"
          )}
        >
          {item.label}
        </span>
      </Link>
    </motion.div>
  )
}
