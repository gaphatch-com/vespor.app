import Link from "next/link"
import {
  Layers,
  ListChecks,
  MessageSquare,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"

const TOOLS: {
  label: string
  description: string
  href: string
  icon: LucideIcon
}[] = [
  {
    label: "Ask Vespor",
    description: "Chat through any concept.",
    href: "/ai/chat",
    icon: MessageSquare,
  },
  {
    label: "Flashcards",
    description: "Notes into a spaced-repetition deck.",
    href: "/ai",
    icon: Layers,
  },
  {
    label: "Quiz",
    description: "Test yourself on any text.",
    href: "/ai",
    icon: ListChecks,
  },
  {
    label: "Explainer",
    description: "Any topic, explained at your level.",
    href: "/ai",
    icon: Sparkles,
  },
  {
    label: "Toolbox",
    description: "ASCII, Big-O, resistor codes, units.",
    href: "/toolbox",
    icon: Wrench,
  },
]

export function AiToolkitSection() {
  return (
    <HubSection
      title="AI toolkit"
      href="/ai"
      linkLabel="All tools"
      className="md:col-span-2"
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          return (
            <Link
              key={tool.label}
              href={tool.href}
              className="group flex items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:border-primary/30 hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
                <Icon aria-hidden className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  {tool.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {tool.description}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </HubSection>
  )
}
