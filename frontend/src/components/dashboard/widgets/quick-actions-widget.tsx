import Link from "next/link"
import { ArrowRight, MessageSquare, FileText, BookOpen } from "lucide-react"

const ACTIONS = [
  {
    href: "/ai/chat",
    icon: MessageSquare,
    label: "Ask Vespor",
    hint: "Your AI study copilot",
  },
  {
    href: "/notes",
    icon: FileText,
    label: "New note",
    hint: "Jot something down",
  },
  {
    href: "/subjects",
    icon: BookOpen,
    label: "Add subject",
    hint: "Organize a course",
  },
]

export function QuickActionsWidget() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {ACTIONS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className="panel group flex items-center gap-3 rounded-xl px-4 py-3.5 transition-all duration-150 hover:-translate-y-px hover:border-primary/30"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
            <a.icon className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-foreground">
              {a.label}
            </span>
            <span className="block text-xs text-muted-foreground">
              {a.hint}
            </span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  )
}
