"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  BookOpen,
  CheckSquare,
  FileText,
  FolderOpen,
  GraduationCap,
  Search,
  type LucideIcon,
} from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { navItems, secondaryDestinations } from "@/lib/nav"
import { cn } from "@/lib/utils"

// ⌘K. Built on the Dialog primitive already in the bundle rather than adding
// `cmdk` — this needs a list, arrow keys and Enter, which is less code than
// the dependency's own README.

type Hit = {
  kind: "subject" | "task" | "note" | "assessment" | "file" | "page"
  id: string
  title: string
  subtitle: string | null
  href: string
}

const KIND_ICON: Record<Hit["kind"], LucideIcon> = {
  subject: BookOpen,
  task: CheckSquare,
  note: FileText,
  assessment: GraduationCap,
  file: FolderOpen,
  page: Search,
}

const KIND_LABEL: Record<Hit["kind"], string> = {
  subject: "Subject",
  task: "Task",
  note: "Note",
  assessment: "Assessment",
  file: "File",
  page: "Go to",
}

const DEBOUNCE_MS = 180

// The topbar button and the keyboard shortcut both open the same dialog. An
// event keeps the open state inside this component rather than threading it
// through AppShell → TopBar for one boolean.
const OPEN_EVENT = "vespor:open-command-palette"

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT))
}

export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<Hit[]>([])
  const [active, setActive] = useState(0)
  const [loading, setLoading] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)

  // Navigation is matched locally: it is a fixed list already in memory, and
  // round-tripping to the server to find "Settings" would be absurd.
  const pageHits: Hit[] = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    // Primary destinations first, then the secondary pages that left the rail
    // but kept their URLs — the palette is how those stay reachable by name.
    return [...navItems, ...secondaryDestinations]
      .filter((n) => n.label.toLowerCase().includes(q))
      .slice(0, 4)
      .map((n) => ({
        kind: "page" as const,
        id: n.href,
        title: n.label,
        subtitle: n.section ?? "Destination",
        href: n.href,
      }))
  }, [query])

  const results = useMemo(() => [...pageHits, ...hits], [pageHits, hits])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    function onOpen() {
      setOpen(true)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener(OPEN_EVENT, onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener(OPEN_EVENT, onOpen)
    }
  }, [])

  // Debounced, and aborted on every keystroke so a slow response for "ma"
  // cannot land after the one for "math" and overwrite it.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setHits([])
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        })
        setHits(res.ok ? await res.json() : [])
      } catch {
        // Abort is the normal path here, not an error worth surfacing.
      } finally {
        setLoading(false)
      }
    }, DEBOUNCE_MS)

    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [query])

  useEffect(() => setActive(0), [results.length])

  // ArrowDown past the fold must scroll the list — without this, keyboard
  // users navigate blind after ~7 results in the flagship ⌘K surface.
  useEffect(() => {
    listRef.current?.children[active]
      ?.querySelector("button")
      ?.scrollIntoView({ block: "nearest" })
  }, [active])

  function go(hit: Hit) {
    setOpen(false)
    setQuery("")
    router.push(hit.href)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault()
      go(results[active])
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-[15%] max-w-lg translate-y-0 gap-0 p-0">
        <DialogTitle className="sr-only">Search</DialogTitle>

        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search subjects, tasks, notes, marks…"
            aria-label="Search"
            className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <ul ref={listRef} className="max-h-80 overflow-y-auto py-1">
          {results.map((hit, i) => {
            const Icon = KIND_ICON[hit.kind]
            return (
              <li key={`${hit.kind}-${hit.id}`}>
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(hit)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-2 text-left",
                    i === active ? "bg-muted" : "bg-transparent"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-foreground">
                      {hit.title}
                    </span>
                    {hit.subtitle ? (
                      <span className="block truncate text-xs text-muted-foreground">
                        {hit.subtitle}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {KIND_LABEL[hit.kind]}
                  </span>
                </button>
              </li>
            )
          })}

          {results.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-muted-foreground">
              {query.trim().length < 2
                ? "Type at least two characters."
                : loading
                  ? "Searching…"
                  : "Nothing matches that."}
            </li>
          ) : null}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
