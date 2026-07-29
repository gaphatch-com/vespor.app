import {
  LayoutDashboard,
  BookOpen,
  FileText,
  FolderOpen,
  CheckSquare,
  CalendarCheck,
  CalendarDays,
  GraduationCap,
  Newspaper,
  Timer,
  Target,
  Layers,
  Wrench,
  Sparkles,
  MessageSquare,
  Users,
  Settings,
  IndianRupee,
  Award,
  Briefcase,
  Building2,
  Library,
  Share2,
  CalendarClock,
  Flame,
  type LucideIcon,
} from "lucide-react"

export type NavGroup =
  "Study" | "Practice" | "Intelligence" | "Campus" | "Account"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  group: NavGroup
}

// Primary sidebar navigation, grouped by area of the app.
// Routes are built out across MVP phases M2–M6; links may 404 until their page lands.
export const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    group: "Study",
  },
  { label: "Subjects", href: "/subjects", icon: BookOpen, group: "Study" },
  { label: "Notes", href: "/notes", icon: FileText, group: "Study" },
  {
    label: "Shared notes",
    href: "/shared-notes",
    icon: Share2,
    group: "Study",
  },
  { label: "Files", href: "/files", icon: FolderOpen, group: "Study" },
  { label: "Tasks", href: "/tasks", icon: CheckSquare, group: "Study" },
  {
    label: "Attendance",
    href: "/attendance",
    icon: CalendarCheck,
    group: "Study",
  },
  {
    label: "Timetable",
    href: "/timetable",
    icon: CalendarDays,
    group: "Study",
  },
  { label: "Marks", href: "/marks", icon: GraduationCap, group: "Study" },
  {
    label: "Expenses",
    href: "/expenses",
    icon: IndianRupee,
    group: "Practice",
  },
  { label: "Briefing", href: "/digest", icon: Newspaper, group: "Study" },
  { label: "Focus", href: "/focus", icon: Timer, group: "Practice" },
  { label: "Planner", href: "/planner", icon: Target, group: "Practice" },
  {
    label: "Smart schedule",
    href: "/schedule",
    icon: CalendarClock,
    group: "Practice",
  },
  { label: "Review", href: "/review", icon: Layers, group: "Practice" },
  { label: "Toolbox", href: "/toolbox", icon: Wrench, group: "Practice" },
  { label: "Skills", href: "/skills", icon: Award, group: "Practice" },
  { label: "Resume", href: "/resume", icon: Briefcase, group: "Practice" },
  {
    label: "Placements",
    href: "/placements",
    icon: Building2,
    group: "Practice",
  },
  { label: "Library", href: "/library", icon: Library, group: "Practice" },
  {
    label: "Ask Vespor",
    href: "/ai/chat",
    icon: MessageSquare,
    group: "Intelligence",
  },
  { label: "AI Tools", href: "/ai", icon: Sparkles, group: "Intelligence" },
  { label: "Community", href: "/community", icon: Users, group: "Campus" },
  {
    label: "Forum & groups",
    href: "/forum",
    icon: MessageSquare,
    group: "Campus",
  },
  { label: "Friend streaks", href: "/friends", icon: Flame, group: "Campus" },
  { label: "Settings", href: "/settings", icon: Settings, group: "Account" },
]

// Render order for the grouped sidebar.
export const navGroupOrder: NavGroup[] = [
  "Study",
  "Practice",
  "Intelligence",
  "Campus",
  "Account",
]
