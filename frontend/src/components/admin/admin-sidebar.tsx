"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { SignOutButton } from "@clerk/nextjs"
import {
  ClipboardList,
  ExternalLink,
  IndianRupee,
  LayoutDashboard,
  LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/waitlist", label: "Waitlist", icon: ClipboardList },
  { href: "/admin/sales", label: "Sales", icon: IndianRupee },
]

function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname()
  const activeHref = items
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce((best, i) => (i.href.length > best.length ? i.href : best), "")

  return (
    <nav className={cn("flex flex-col gap-1 px-3", className)}>
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            href === activeHref
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </Link>
      ))}
    </nav>
  )
}

export function AdminSidebar() {
  return (
    <>
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface/70 backdrop-blur-xl md:flex">
        <Link href="/admin" className="flex items-center gap-2.5 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground shadow-sm">
            S
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">
            Admin
          </span>
        </Link>
        <div className="mt-2 flex-1 overflow-y-auto pb-6">
          <NavLinks />
        </div>
        <div className="flex flex-col gap-1 border-t border-border p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ExternalLink className="h-[18px] w-[18px]" />
            View site
          </Link>
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-[18px] w-[18px]" />
              Sign out
            </button>
          </SignOutButton>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="sticky top-0 z-30 flex items-center gap-1 overflow-x-auto border-b border-border bg-surface/80 px-2 py-2 backdrop-blur md:hidden">
        <span className="mx-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground">
          S
        </span>
        <NavLinks className="flex-row gap-1 px-0" />
      </div>
    </>
  )
}
