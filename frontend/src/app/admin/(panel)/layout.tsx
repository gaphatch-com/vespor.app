import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { SignOutButton } from "@clerk/nextjs"
import { adminConfigured, isAdminSession } from "@/lib/auth/admin-auth"
import { AdminSidebar } from "@/features/admin/components/admin-sidebar"
import { AdminTopBar } from "@/features/admin/components/admin-topbar"
import { ConfirmDialogHost } from "@/components/shared/confirm-dialog"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Vespor Admin",
  robots: { index: false, follow: false },
}

function Message({ children }: { children: React.ReactNode }) {
  return (
    <main className="v2-landing flex min-h-screen items-center justify-center bg-surface px-4 text-foreground">
      <div className="max-w-md text-center text-sm text-muted-foreground">
        {children}
      </div>
    </main>
  )
}

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (!adminConfigured()) {
    return (
      <Message>
        Admin access is not configured. Set <code>ADMIN_EMAILS</code> (a
        comma-separated allowlist) in the environment to enable this dashboard.
      </Message>
    )
  }

  const { userId } = await auth()
  if (!userId) redirect("/sign-in?redirect_url=%2Fadmin")

  // Signed in, but this account isn't on the allowlist.
  if (!(await isAdminSession())) {
    return (
      <Message>
        <p className="font-medium text-foreground">Not authorized</p>
        <p className="mt-1">
          This account isn&apos;t an admin. Sign in with a founder account to
          access the dashboard.
        </p>
        <SignOutButton redirectUrl="/sign-in?redirect_url=%2Fadmin">
          <button className="mt-4 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
            Sign out &amp; switch account
          </button>
        </SignOutButton>
      </Message>
    )
  }

  return (
    <div className="v2-landing min-h-screen bg-surface text-foreground">
      <AdminSidebar />
      <div className="flex min-h-screen flex-col md:pl-64">
        <AdminTopBar />
        <main className="flex-1">
          <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
            {children}
          </div>
        </main>
      </div>
      <ConfirmDialogHost />
    </div>
  )
}
