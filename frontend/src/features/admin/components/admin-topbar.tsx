"use client"

import { Menu, LogOut } from "lucide-react"
import { usePathname } from "next/navigation"
import { useUser, SignOutButton } from "@clerk/nextjs"
import { adminNavItems } from "@/lib/auth/admin-nav"
import { Button } from "@/components/ui/button"
import { StatusLamp } from "@/components/control/status-lamp"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { useAppStore } from "@/store/app-store"

function initials(name?: string | null, email?: string | null) {
  if (name) {
    return name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }
  return (email?.[0] ?? "A").toUpperCase()
}

// Admin equivalent of the main app's TopBar — same mobile-menu-trigger +
// ThemeToggle shape, plus a simplified account menu (name/email + sign out)
// and a LIVE status lamp for the console.
export function AdminTopBar() {
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const { user } = useUser()
  const email = user?.primaryEmailAddress?.emailAddress
  const name = user?.fullName
  const pathname = usePathname()
  const section = adminNavItems
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .reduce<(typeof adminNavItems)[number] | null>(
      (best, i) => (!best || i.href.length > best.href.length ? i : best),
      null
    )

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-sm md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="pressable md:hidden"
        aria-label="Open menu"
        onClick={toggleSidebar}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="label-mono flex items-center gap-2">
        <span className="text-primary">Admin</span>
        <span aria-hidden className="text-border">
          /
        </span>
        <span>{section?.label ?? "Overview"}</span>
      </div>

      <div className="flex-1" />

      <StatusLamp tone="live" label="Live" className="hidden sm:flex" />

      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="pressable rounded-full"
            aria-label="Account menu"
          >
            <Avatar className="h-8 w-8">
              {user?.imageUrl ? (
                <AvatarImage src={user.imageUrl} alt={name ?? ""} />
              ) : null}
              <AvatarFallback>{initials(name, email)}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        {/* Same portal-escapes-the-dark-lock problem as the sidebar sheet. */}
        <DropdownMenuContent
          align="end"
          className="v2-landing w-56 bg-popover text-popover-foreground"
        >
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">{name ?? "Admin"}</span>
            {email ? (
              <span className="text-xs font-normal text-muted-foreground">
                {email}
              </span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <SignOutButton redirectUrl="/">
            <DropdownMenuItem className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </SignOutButton>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
