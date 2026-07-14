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
    <nav className="flex flex-col gap-1 px-3">
      {adminNavItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            href === activeHref
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </Link>
      ))}
    </nav>
  )
}

function AdminSidebarBrand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 px-5 py-4">
      <LogoMark size={36} aria-hidden />
      <span className="font-display text-xl font-extrabold tracking-tight">
        Admin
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
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface/70 backdrop-blur-xl md:flex">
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
