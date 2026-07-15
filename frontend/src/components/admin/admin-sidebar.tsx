"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { LogoMark } from "@/components/brand/logo"
import { StatusLamp } from "@/components/control/status-lamp"
import { adminNavItems } from "@/lib/admin-nav"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"

// Admin nav styled as an instrument channel list — mirrors the main app's
// SidebarNav (components/layout/sidebar-nav.tsx): mono channel index per row,
// phosphor left-edge bar on the active channel.
function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const activeHref = adminNavItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  return (
    <nav className="flex flex-col gap-0.5 px-2">
      <p className="label-mono px-3 pb-1.5">Founder desk</p>
      {adminNavItems.map(({ href, label, icon: Icon }, i) => {
        const active = href === activeHref
        return (
          <Link
            key={href}
            href={href}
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
              {String(i + 1).padStart(2, "0")}
            </span>
            <Icon
              className={cn(
                "h-[18px] w-[18px] shrink-0 transition-colors",
                active ? "text-primary" : ""
              )}
            />
            <span className="font-medium">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function AdminSidebarBrand() {
  return (
    <Link href="/admin" className="flex flex-col gap-2 border-b border-border px-4 py-4">
      <div className="flex items-center gap-2.5">
        <LogoMark size={28} aria-hidden />
        <span className="font-display text-sm font-bold tracking-tight text-foreground">
          VESPOR ADMIN
        </span>
      </div>
      <StatusLamp tone="live" label="CONSOLE ONLINE" />
    </Link>
  )
}

function AdminSidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border p-2">
      <Link
        href="/"
        onClick={onNavigate}
        className="pressable flex items-center gap-2.5 rounded px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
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
      {/* Desktop rail — the console's instrument channel */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface/80 backdrop-blur-xl md:flex">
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
