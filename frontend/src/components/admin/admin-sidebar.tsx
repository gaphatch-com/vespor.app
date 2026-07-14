"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { LogoMark } from "@/components/brand/logo"
import { adminNavItems } from "@/lib/admin-nav"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"

// Shared nav list used by both the desktop sidebar and the mobile sheet —
// mirrors the main app's SidebarNav pattern (components/layout/sidebar-nav.tsx).
function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const activeHref = adminNavItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  return (
    <nav className="flex flex-col gap-0.5 px-3">
      <p className="px-3 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
        Founder desk
      </p>
      {adminNavItems.map(({ href, label, icon: Icon }, i) => {
        const active = href === activeHref
        return (
          <Link
            key={href}
            href={href}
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
                "font-mono text-[10px] tabular-nums",
                active ? "text-primary" : "text-muted-foreground/50"
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <Icon
              className={cn("h-[18px] w-[18px]", active ? "text-primary" : "")}
            />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

function AdminSidebarBrand() {
  return (
    <Link href="/admin" className="flex flex-col gap-1.5 px-5 py-4">
      <div className="flex items-center gap-2.5">
        <LogoMark size={32} aria-hidden />
        <span className="font-display text-xl font-extrabold tracking-tight">
          Admin
        </span>
      </div>
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/70">
        Founder register · 2026
      </span>
    </Link>
  )
}

function AdminSidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border p-3">
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ExternalLink className="h-[18px] w-[18px]" />
        View site
      </Link>
    </div>
  )
}

// Desktop: fixed left rail. Mobile: slide-over sheet driven by the app store
// (same interaction pattern as the main app's Sidebar — see
// components/layout/sidebar.tsx). Sign-out lives in AdminTopBar now, so the
// footer here is just the "View site" link.
export function AdminSidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <>
      {/* Desktop rail — the register's binding */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface/70 backdrop-blur-xl md:flex">
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-primary via-secondary to-primary/40"
        />
        <AdminSidebarBrand />
        <div className="mt-2 flex-1 overflow-y-auto pb-6">
          <AdminNavLinks />
        </div>
        <AdminSidebarFooter />
      </aside>

      {/* Mobile sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="flex w-64 flex-col p-0">
          <AdminSidebarBrand />
          <div className="mt-2 flex-1 overflow-y-auto pb-6">
            <AdminNavLinks onNavigate={() => setSidebarOpen(false)} />
          </div>
          <AdminSidebarFooter onNavigate={() => setSidebarOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  )
}
