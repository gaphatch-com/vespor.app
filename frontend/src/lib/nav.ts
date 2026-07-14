import {
  LayoutDashboard,
  BookOpen,
  FileText,
  FolderOpen,
  CheckSquare,
  CalendarCheck,
  Sparkles,
  MessageSquare,
  Users,
  Settings,
  type LucideIcon,
} from "lucide-react"

export type NavGroup = "Study" | "Intelligence" | "Campus" | "Account"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  group: NavGroup
}

// Primary sidebar navigation, grouped like the tabbed sections of a register.
// Routes are built out across MVP phases M2–M6; links may 404 until their page lands.
export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, group: "Study" },
  { label: "Subjects", href: "/subjects", icon: BookOpen, group: "Study" },
  { label: "Notes", href: "/notes", icon: FileText, group: "Study" },
  { label: "Files", href: "/files", icon: FolderOpen, group: "Study" },
  { label: "Tasks", href: "/tasks", icon: CheckSquare, group: "Study" },
  { label: "Attendance", href: "/attendance", icon: CalendarCheck, group: "Study" },
  { label: "Ask Vespor", href: "/ai/chat", icon: MessageSquare, group: "Intelligence" },
  { label: "AI Tools", href: "/ai", icon: Sparkles, group: "Intelligence" },
  { label: "Community", href: "/community", icon: Users, group: "Campus" },
  { label: "Settings", href: "/settings", icon: Settings, group: "Account" },
]

// Render order for the grouped sidebar.
export const navGroupOrder: NavGroup[] = [
  "Study",
  "Intelligence",
  "Campus",
  "Account",
]
