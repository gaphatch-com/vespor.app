"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Users,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Floating capsule bottom nav for mobile web — mirrors the native iOS tab
// bar. Desktop keeps the left rail (Sidebar); this is hidden at `md:` and up.
const SLOTS = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Subjects", href: "/subjects", icon: BookOpen },
] as const

const SLOTS_RIGHT = [
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Community", href: "/community", icon: Users },
] as const

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function BottomNav() {
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const aiActive = isActive(pathname, "/ai")

  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-3 md:hidden"
    >
      <div className="glass warm-shadow-lg flex items-center gap-1 rounded-full border border-border px-2 py-2">
        {SLOTS.map((item) => (
          <NavSlot
            key={item.href}
            item={item}
            active={isActive(pathname, item.href)}
            reduceMotion={!!reduceMotion}
          />
        ))}

        {/* Center — raised AI sparkle button */}
        <motion.div
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          className="px-1"
        >
          <Link
            href="/ai/chat"
            aria-label="Ask Vespor"
            aria-current={aiActive ? "page" : undefined}
            className={cn(
              "-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground warm-shadow-lg transition-transform",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            )}
          >
            <Sparkles className="h-6 w-6" />
          </Link>
        </motion.div>

        {SLOTS_RIGHT.map((item) => (
          <NavSlot
            key={item.href}
            item={item}
            active={isActive(pathname, item.href)}
            reduceMotion={!!reduceMotion}
          />
        ))}
      </div>
    </nav>
  )
}

function NavSlot({
  item,
  active,
  reduceMotion,
}: {
  item: { label: string; href: string; icon: typeof LayoutDashboard }
  active: boolean
  reduceMotion: boolean
}) {
  const Icon = item.icon
  return (
    <motion.div whileTap={reduceMotion ? undefined : { scale: 0.94 }}>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex w-14 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          // Colour is never the only signal (WCAG 1.4.1) — active gets the
          // same tinted-pill vocabulary as the sidebar rail.
          active && "bg-primary/10"
        )}
      >
        <Icon
          className={cn(
            "h-5 w-5",
            active ? "text-primary" : "text-muted-foreground"
          )}
        />
        <span
          className={cn(
            "text-[10px] font-medium",
            active ? "text-primary" : "text-muted-foreground"
          )}
        >
          {item.label}
        </span>
      </Link>
    </motion.div>
  )
}
