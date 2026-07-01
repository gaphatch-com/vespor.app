"use client"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"
import { SidebarBrand, SidebarNav } from "@/components/layout/sidebar-nav"

// Desktop: fixed left rail. Mobile: slide-over sheet driven by the app store.
export function Sidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)

  return (
    <>
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface/70 backdrop-blur-xl md:flex">
        <SidebarBrand />
        <div className="mt-2 flex-1 overflow-y-auto pb-6">
          <SidebarNav />
        </div>
      </aside>

      {/* Mobile sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarBrand />
          <div className="mt-2">
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
