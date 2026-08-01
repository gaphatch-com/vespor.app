"use client"

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Building2, Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { fetchDegradable } from "@/lib/degraded"
import { cn } from "@/lib/utils"

export type University = {
  id: string
  name: string
  shortName: string | null
  city: string | null
}

const ROW_HEIGHT = 44
const LIST_HEIGHT = 220
const OVERSCAN = 4

interface CollegePickerProps {
  search: string
  universityId: string | null
  /** Defer the registry fetch until the college step has been reached. */
  enabled: boolean
  onType: (text: string) => void
  onPick: (u: University) => void
}

/**
 * Typed-first college entry. The registry is only a suggestion list —
 * /api/universities has no search param, so filtering is client-side, the
 * fetch is deferred until this step is reached, and the match list is
 * hand-windowed (fixed-height rows, scroll-position slicing) so a
 * thousand-row registry renders ~13 buttons instead of a thousand.
 */
export function CollegePicker({
  search,
  universityId,
  enabled,
  onType,
  onPick,
}: CollegePickerProps) {
  const [scrollTop, setScrollTop] = useState(0)

  const { data } = useQuery({
    queryKey: ["universities"],
    queryFn: () => fetchDegradable<University[]>("/api/universities", []),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    // The `?? []` lives inside the memo: as a separate const it is a new array
    // identity every render, which would defeat the memo entirely.
    return (data?.data ?? []).filter((u) =>
      `${u.name} ${u.shortName ?? ""} ${u.city ?? ""}`.toLowerCase().includes(q)
    )
  }, [data, search])

  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN)
  const visibleCount = Math.ceil(LIST_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2
  const visible = filtered.slice(start, start + visibleCount)

  return (
    <div className="flex flex-col gap-3">
      <Input
        placeholder="e.g. St. Joseph's College, Bengaluru"
        value={search}
        onChange={(e) => onType(e.target.value)}
      />
      {filtered.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p className="px-1 text-xs text-muted-foreground">
            Others have added:
          </p>
          <div
            className="overflow-y-auto rounded-lg border border-border"
            style={{ maxHeight: LIST_HEIGHT }}
            onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          >
            <div
              className="relative"
              style={{ height: filtered.length * ROW_HEIGHT }}
            >
              {visible.map((u, i) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onPick(u)}
                  style={{ top: (start + i) * ROW_HEIGHT, height: ROW_HEIGHT }}
                  className={cn(
                    "absolute inset-x-0 flex items-center gap-2.5 px-3 text-left text-sm transition-colors hover:bg-muted",
                    universityId === u.id && "bg-primary/5 text-primary"
                  )}
                >
                  <Building2
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {u.name}
                    {u.city ? (
                      <span className="text-muted-foreground"> · {u.city}</span>
                    ) : null}
                  </span>
                  {universityId === u.id ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
