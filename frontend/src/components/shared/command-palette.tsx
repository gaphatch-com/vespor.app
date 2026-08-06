"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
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
import { commandActions, type CommandAction } from "@/lib/command-actions"
import { cn } from "@/lib/utils"

// ⌘K. Built on the Dialog primitive already in the bundle rather than adding
// `cmdk` — this needs a list, arrow keys and Enter, which is less code than
// the dependency's own README.

type Hit = {
  kind: "subject" | "task" | "note" | "assessment" | "file" | "page" | "action"
  id: string
  title: string
  subtitle: string | null
  /** null for actions — they run instead of navigating. */
  href: string | null
  /** Actions carry their own icon; everything else falls back to KIND_ICON. */
  icon?: LucideIcon
  action?: CommandAction
}

const KIND_ICON: Record<Hit["kind"], LucideIcon> = {
  subject: BookOpen,
  task: CheckSquare,
  note: FileText,
  assessment: GraduationCap,
  file: FolderOpen,
  page: Search,
  // Never reached: every action hit supplies `icon` from the registry.
  action: Search,
}

const KIND_LABEL: Record<Hit["kind"], string> = {
  subject: "Subject",
  task: "Task",
  note: "Note",
  assessment: "Assessment",
  file: "File",
  page: "Go to",
  action: "Action",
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
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<Hit[]>([])
  const [active, setActive] = useState(0)
  const [loading, setLoading] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)

  // Actions are the resting state: an empty query lists all of them in registry
  // order, so ⌘K opens onto "what can I do" rather than an instruction to type.
  const actionHits: Hit[] = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matches = q
      ? commandActions.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            a.keywords.some((k) => k.includes(q))
        )
      : commandActions
    return matches.slice(0, 5).map((a) => ({
      kind: "action" as const,
      id: a.id,
      title: a.label,
      subtitle: null,
      href: null,
      icon: a.icon,
      action: a,
    }))
  }, [query])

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

  const results = useMemo(
    () => [...actionHits, ...pageHits, ...hits],
    [actionHits, pageHits, hits]
  )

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
    // Close and clear FIRST. `new-note` navigates, and a palette still open over
    // a route change reads as a hang.
    setOpen(false)
    setQuery("")
    if (hit.action) {
      void hit.action.run({ router, queryClient })
      return
    }
    if (hit.href) router.push(hit.href)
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
          {/* Arrow keys move a purely visual highlight. Without the combobox
              roles below, a screen reader hears only "Search, edit text" and is
              never told the list exists, how many results there are, or which
              one Enter would open. */}
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search subjects, tasks, notes, marks…"
            aria-label="Search"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="command-palette-results"
            aria-autocomplete="list"
            aria-activedescendant={
              results[active]
                ? `cmdk-opt-${results[active].kind}-${results[active].id}`
                : undefined
            }
            className="h-12 w-full bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground"
          />
        </div>

        <ul
          ref={listRef}
          id="command-palette-results"
          role="listbox"
          aria-label="Results"
          className="max-h-80 overflow-y-auto py-1"
        >
          {results.map((hit, i) => {
            const Icon = hit.icon ?? KIND_ICON[hit.kind]
            return (
              <li key={`${hit.kind}-${hit.id}`} role="presentation">
                <button
                  id={`cmdk-opt-${hit.kind}-${hit.id}`}
                  role="option"
                  aria-selected={i === active}
                  // Focus stays in the input — the option is referenced by
                  // aria-activedescendant, so it must not be a tab stop.
                  tabIndex={-1}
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
              {loading ? "Searching…" : "Nothing matches that."}
            </li>
          ) : null}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
