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

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
}

// Primary sidebar navigation. Routes are built out across MVP phases M2–M6;
// links may 404 until their page lands.
export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Subjects", href: "/subjects", icon: BookOpen },
  { label: "Notes", href: "/notes", icon: FileText },
  { label: "Files", href: "/files", icon: FolderOpen },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Attendance", href: "/attendance", icon: CalendarCheck },
  { label: "Ask Vespor", href: "/ai/chat", icon: MessageSquare },
  { label: "AI Tools", href: "/ai", icon: Sparkles },
  { label: "Community", href: "/community", icon: Users },
  { label: "Settings", href: "/settings", icon: Settings },
]
