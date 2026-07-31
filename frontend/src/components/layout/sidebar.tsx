"use client"

import { SidebarBrand, SidebarNav } from "@/components/layout/sidebar-nav"

// Desktop: fixed 240px left rail. There is no collapsed mode, no ⌘B, and no
// persisted width — six labelled destinations fit without needing to shrink,
// and the collapse control was the only thing the app's Zustand store existed
// to hold.
//
// Mobile has no sheet either: BottomNav carries the same six destinations, so
// a hamburger would be a second way to reach the same places.
export function Sidebar() {
  return (
    <aside className="safe-top fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface md:flex">
      <SidebarBrand />
      <div className="flex-1 overflow-y-auto overflow-x-hidden pb-4">
        <SidebarNav />
      </div>
    </aside>
  )
}
