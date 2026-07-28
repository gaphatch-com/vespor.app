"use client"

import { PanelLeft, PanelLeftClose } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"
import { SidebarBrand, SidebarNav } from "@/components/layout/sidebar-nav"
import { cn } from "@/lib/utils"

// Desktop: fixed left rail, expanded (240px) or collapsed to an icon strip
// (64px) — toggled from the footer control, the topbar, or ⌘B; the preference
// persists. Mobile: slide-over sheet via the hamburger, always full-width nav
// (a rail makes no sense in a sheet you summoned to read labels).
export function Sidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleCollapsed = useAppStore((s) => s.toggleSidebarCollapsed)

  return (
    <>
      <aside
        className={cn(
          "safe-top fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out motion-reduce:transition-none md:flex",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <SidebarBrand collapsed={collapsed} />
        <div className="flex-1 overflow-y-auto overflow-x-hidden pb-4">
          <SidebarNav collapsed={collapsed} />
        </div>
        {/* Footer control — always visible, never scrolled away. */}
        <div className="border-t border-border p-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={`${collapsed ? "Expand" : "Collapse"} sidebar (⌘B)`}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-lg text-sm text-muted-foreground transition-colors duration-150 hover:bg-muted/70 hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              collapsed ? "w-full justify-center" : "w-full px-3"
            )}
          >
            {collapsed ? (
              <PanelLeft className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" />
                <span className="flex-1 text-left">Collapse</span>
                <kbd className="rounded border border-border px-1 text-[10px] text-muted-foreground/70">
                  ⌘B
                </kbd>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent
          side="left"
          className="flex h-full w-60 flex-col bg-surface p-0"
        >
          {/* Radix announces an unnamed dialog (and logs an error) without a
              title; sr-only keeps it for AT without adding chrome. */}
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBrand />
          {/* 17 items outgrow a 667px phone — the sheet scrolls like the rail. */}
          <div className="flex-1 overflow-y-auto pb-4 pt-1">
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
