"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { LogoMark } from "@/components/brand/logo"
import { adminNavItems } from "@/lib/admin-nav"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"

// Admin nav — same quiet pattern as the main app's SidebarNav: a grouped
// list where the active page gets a soft tinted pill and a colored icon.
function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const activeHref = adminNavItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  return (
    <nav className="flex flex-col gap-px px-3">
      <p className="px-3 pb-1.5 text-[11px] font-medium text-muted-foreground/70">
        Admin
      </p>
      {adminNavItems.map(({ href, label, icon: Icon }) => {
        const active = href === activeHref
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors duration-150",
              active
                ? "register-tab bg-primary/[0.08] font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                active ? "text-primary" : "text-muted-foreground/80"
              )}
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
    <Link href="/admin" className="flex flex-col gap-2 border-b border-border px-4 py-4">
      <div className="flex items-center gap-2.5">
        <LogoMark size={28} aria-hidden />
        <span className="font-display text-sm font-semibold tracking-tight text-foreground">
          Vespor Admin
        </span>
      </div>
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface md:flex">
        <AdminSidebarBrand />
        <div className="mt-2 flex-1 overflow-y-auto pb-6">
          <AdminNavLinks />
        </div>
        <AdminSidebarFooter />
      </aside>

      {/* Mobile sheet. `v2-landing` is repeated here on purpose: the admin
          panel's dark lock lives on a wrapper div, but Radix portals this
          content to document.body, outside that element — so without the class
          the drawer renders in the app's light/dark theme while the panel
          behind it stays dark. */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent
          side="left"
          className="v2-landing flex w-64 flex-col bg-surface p-0 text-foreground"
        >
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
