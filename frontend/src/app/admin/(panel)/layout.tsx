import { redirect } from "next/navigation"
import { adminConfigured, isAdminSession } from "@/lib/admin-auth"
import { AdminSidebar } from "@/components/admin/admin-sidebar"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Scholr Admin",
  robots: { index: false, follow: false },
}

export default function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (!adminConfigured()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-foreground">
        <p className="max-w-md text-center text-sm text-muted-foreground">
          Admin access is not configured. Set <code>ADMIN_SECRET</code> in the
          environment to enable this dashboard.
        </p>
      </main>
    )
  }
  if (!isAdminSession()) redirect("/admin/login")

  return (
    <div className="min-h-screen bg-surface text-foreground">
      <AdminSidebar />
      <main className="md:pl-64">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
          {children}
        </div>
      </main>
    </div>
  )
}
