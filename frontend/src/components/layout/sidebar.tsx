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
      {/* Desktop rail — the register's binding */}
      <aside className="glass safe-top fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border md:flex">
        {/* Coral binding edge */}
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-primary via-secondary to-primary/40"
        />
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
