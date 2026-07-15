"use client"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"
import { SidebarBrand, SidebarNav } from "@/components/layout/sidebar-nav"

// Desktop: fixed left instrument rail. Mobile: slide-over sheet.
export function Sidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <>
      {/* Desktop rail — a console panel with a faint scanline wash */}
      <aside className="safe-top fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface md:flex">
        <div
          aria-hidden
          className="scanlines pointer-events-none absolute inset-0 opacity-40"
        />
        <div className="relative flex min-h-0 flex-1 flex-col">
          <SidebarBrand />
          <div className="mt-3 flex-1 overflow-y-auto pb-6">
            <SidebarNav />
          </div>
          <div className="border-t border-border px-4 py-3">
            <p className="label-mono">VESPOR OS · v1.0</p>
          </div>
        </div>
      </aside>

      {/* Mobile sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-64 bg-surface p-0">
          <SidebarBrand />
          <div className="mt-3">
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
