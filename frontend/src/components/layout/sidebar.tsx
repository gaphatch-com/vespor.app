"use client"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useAppStore } from "@/store/app-store"
import { SidebarBrand, SidebarNav } from "@/components/layout/sidebar-nav"

// Desktop: fixed left rail (hideable from the topbar toggle; preference
// persists). Mobile: slide-over sheet — always available via the hamburger,
// even while the desktop rail is hidden.
export function Sidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen)
  const sidebarHidden = useAppStore((s) => s.sidebarHidden)

  return (
    <>
      {!sidebarHidden && (
        <aside className="safe-top fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface md:flex">
          <SidebarBrand />
          <div className="flex-1 overflow-y-auto pb-6">
            <SidebarNav />
          </div>
        </aside>
      )}

      {/* Mobile sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-60 bg-surface p-0">
          <SidebarBrand />
          <div className="pt-1">
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
