"use client"

import { type ReactNode, useEffect } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { TopBar } from "@/components/layout/topbar"
import { BottomNav } from "@/components/layout/bottom-nav"
import { PageTransition } from "@/components/layout/page-transition"
import { CommandPalette } from "@/components/shared/command-palette"
import { useAppStore } from "@/store/app-store"
import { cn } from "@/lib/utils"

/**
 * Client shell for signed-in pages. Owns the desktop sidebar-collapse
 * preference: the content column's left padding follows the rail's width, and
 * the persisted store is rehydrated after mount (skipHydration) so SSR markup
 * and the first client render always match. ⌘B toggles the rail — except
 * while typing, where ⌘B means bold (TipTap) and must stay the editor's.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)

  useEffect(() => {
    void useAppStore.persist.rehydrate()
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return
      if (e.key.toLowerCase() !== "b") return
      const t = e.target as HTMLElement | null
      if (t?.closest("input, textarea, select, [contenteditable]")) return
      e.preventDefault()
      useAppStore.getState().toggleSidebarCollapsed()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <div className="min-h-screen">
      {/* First tabbable element on every page — WCAG 2.4.1. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <Sidebar />
      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200 motion-reduce:transition-none",
          collapsed ? "md:pl-16" : "md:pl-60"
        )}
      >
        <TopBar />
        <main
          id="main"
          tabIndex={-1}
          className="flex-1 p-4 pb-24 outline-none md:p-6 md:pb-6"
        >
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <BottomNav />
      {/* Mounted once for the whole signed-in shell — ⌘K works on every page. */}
      <CommandPalette />
    </div>
  )
}
