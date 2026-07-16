import { type ReactNode } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { ConfirmDialogHost } from "@/components/shared/confirm-dialog"

// These pages are per-user and behind auth, so they must never be statically
// prerendered — the client shell calls useUser(), which throws at build time
// when Clerk isn't configured (e.g. in CI). Rendering dynamically defers that to
// request time, where ClerkProvider is mounted. Same convention as admin/(panel).
export const dynamic = "force-dynamic"

// App shell for all signed-in pages. Route protection is handled by
// middleware.ts; the shell itself (sidebar/topbar/bottom-nav + the desktop
// hide-sidebar preference) lives in components/layout/app-shell.tsx.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <ConfirmDialogHost />
    </>
  )
}
