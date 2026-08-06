"use client"

import { type ReactNode } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { TopBar } from "@/components/layout/topbar"
import { BottomNav } from "@/components/layout/bottom-nav"
import { PageTransition } from "@/components/layout/page-transition"
import { CommandPalette } from "@/components/shared/command-palette"
import { GlobalActionsHost } from "@/components/shared/global-actions-host"

/**
 * Client shell for signed-in pages. It holds no state: the rail is a fixed
 * 240px, so the content column's padding is static and there is nothing to
 * rehydrate. ⌘B is gone with the collapse mode it toggled — which also returns
 * ⌘B to TipTap, where it means bold.
 */
export function AppShell({ children }: { children: ReactNode }) {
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
      <div className="flex min-h-screen flex-col md:pl-60">
        <TopBar />
        <main
          id="main"
          tabIndex={-1}
          className="flex-1 p-4 pb-24 outline-hidden md:p-6 md:pb-6"
        >
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <BottomNav />
      {/* Mounted once for the whole signed-in shell — ⌘K works on every page. */}
      <CommandPalette />
      {/* Ditto the global create dialogs, so "New task" works from anywhere. */}
      <GlobalActionsHost />
    </div>
  )
}
