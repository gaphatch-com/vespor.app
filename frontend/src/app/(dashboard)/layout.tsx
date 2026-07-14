import { type ReactNode } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { TopBar } from "@/components/layout/topbar"
import { ConfirmDialogHost } from "@/components/shared/confirm-dialog"

// These pages are per-user and behind auth, so they must never be statically
// prerendered — the client shell calls useUser(), which throws at build time
// when Clerk isn't configured (e.g. in CI). Rendering dynamically defers that to
// request time, where ClerkProvider is mounted. Same convention as admin/(panel).
export const dynamic = "force-dynamic"

// App shell for all signed-in pages. Route protection is handled by middleware.ts.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="flex min-h-screen flex-col md:pl-64">
        <TopBar />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
      <ConfirmDialogHost />
    </div>
  )
}
