import {
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
}

// Admin panel sidebar navigation — mirrors the shape of `lib/nav.ts`.
export const adminNavItems: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Waitlist", href: "/admin/waitlist", icon: ClipboardList },
  { label: "Sales", href: "/admin/sales", icon: IndianRupee },
  { label: "Moderation", href: "/admin/moderation", icon: ShieldAlert },
]
