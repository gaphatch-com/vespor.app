import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  FileText,
  Flame,
  FolderOpen,
  GraduationCap,
  IndianRupee,
  Layers,
  Library,
  ListChecks,
  MessageSquare,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Timer,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  /** Route prefixes (beyond `href`) that keep this destination active. */
  match?: string[]
  /** Owning destination label — palette subtitle for secondary pages. */
  section?: string
}

/**
 * THE six destinations. This array drives BOTH the desktop rail and the
 * mobile bottom bar — neither may hardcode its own list.
 *
 * Contracts §2 specified five (Today/Study/Subjects/Life/Library). Career is
 * the sixth, added because the resume/skills/placements cluster shipped after
 * contracts was authored and had no home; Library left primary nav in the same
 * move, so `/library` and `/community` no longer collide by name. The
 * consequence for the bottom bar is in `bottom-nav.tsx`: six slots cannot have
 * a raised centre, so the centre-Today treatment contracts described is gone.
 *
 * `/study` and `/life` are hub pages that do not exist yet — they arrive with
 * their own plans. Both must land before any deploy.
 */
export const navItems: NavItem[] = [
  {
    label: "Today",
    href: "/dashboard",
    icon: Sun,
    match: ["/planner", "/digest"],
  },
  {
    label: "Study",
    href: "/study",
    icon: BookOpen,
    match: [
      "/notes",
      "/files",
      "/ai",
      "/review",
      "/focus",
      "/toolbox",
      "/shared-notes",
      "/library",
    ],
  },
  { label: "Subjects", href: "/subjects", icon: GraduationCap },
  {
    label: "Life",
    href: "/life",
    icon: CalendarCheck,
    match: [
      "/tasks",
      "/timetable",
      "/attendance",
      "/marks",
      "/expenses",
      "/schedule",
    ],
  },
  {
    label: "Career",
    href: "/resume",
    icon: Briefcase,
    match: ["/skills", "/placements"],
  },
  {
    label: "Campus",
    href: "/community",
    icon: Users,
    match: ["/forum", "/friends"],
  },
]

/**
 * Secondary destinations — NOT rendered in the rail or bottom bar. They feed
 * the ⌘K palette's "Go to" hits and the topbar section label, so every page
 * that kept its URL stays reachable by name. Habits' href is palette-only
 * (query strings never match a pathname).
 */
export const secondaryDestinations: NavItem[] = [
  { label: "Notes", href: "/notes", icon: FileText, section: "Study" },
  {
    label: "Shared notes",
    href: "/shared-notes",
    icon: Share2,
    section: "Study",
  },
  { label: "Files", href: "/files", icon: FolderOpen, section: "Study" },
  { label: "AI Tools", href: "/ai", icon: Sparkles, section: "Study" },
  {
    label: "Ask Vespor",
    href: "/ai/chat",
    icon: MessageSquare,
    section: "Study",
  },
  { label: "Review", href: "/review", icon: Layers, section: "Study" },
  { label: "Focus", href: "/focus", icon: Timer, section: "Study" },
  { label: "Toolbox", href: "/toolbox", icon: Wrench, section: "Study" },
  { label: "Library", href: "/library", icon: Library, section: "Study" },
  { label: "Tasks", href: "/tasks", icon: CheckSquare, section: "Life" },
  {
    label: "Habits",
    href: "/life?view=habits",
    icon: ListChecks,
    section: "Life",
  },
  {
    label: "Timetable",
    href: "/timetable",
    icon: CalendarDays,
    section: "Life",
  },
  {
    label: "Attendance",
    href: "/attendance",
    icon: CalendarCheck,
    section: "Life",
  },
  { label: "Marks", href: "/marks", icon: GraduationCap, section: "Life" },
  { label: "Expenses", href: "/expenses", icon: IndianRupee, section: "Life" },
  {
    label: "Smart schedule",
    href: "/schedule",
    icon: CalendarClock,
    section: "Life",
  },
  { label: "Resume", href: "/resume", icon: Briefcase, section: "Career" },
  { label: "Skills", href: "/skills", icon: Award, section: "Career" },
  {
    label: "Placements",
    href: "/placements",
    icon: Building2,
    section: "Career",
  },
  { label: "Community", href: "/community", icon: Users, section: "Campus" },
  {
    label: "Forum & groups",
    href: "/forum",
    icon: MessageSquare,
    section: "Campus",
  },
  { label: "Friend streaks", href: "/friends", icon: Flame, section: "Campus" },
  { label: "Settings", href: "/settings", icon: Settings, section: "Account" },
]

function longestMatch(pathname: string, items: NavItem[]): NavItem | null {
  let best: NavItem | null = null
  let bestLen = 0
  for (const item of items) {
    for (const prefix of [item.href, ...(item.match ?? [])]) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        if (prefix.length > bestLen) {
          best = item
          bestLen = prefix.length
        }
      }
    }
  }
  return best
}

/** Which of the destinations is lit — rail + bottom bar use ONLY this. */
export function activePrimary(pathname: string): NavItem | null {
  return longestMatch(pathname, navItems)
}

/** Most specific known destination — topbar section label uses this. */
export function activeDestination(pathname: string): NavItem | null {
  return longestMatch(pathname, [...navItems, ...secondaryDestinations])
}
