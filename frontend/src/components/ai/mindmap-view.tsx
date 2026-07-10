"use client"

import type { MindMap } from "@/hooks/use-ai"

const BRANCH_ACCENTS = [
  "border-l-primary",
  "border-l-secondary",
  "border-l-tertiary",
  "border-l-destructive",
  "border-l-primary",
  "border-l-secondary",
]

export function MindMapView({ data }: { data: MindMap }) {
  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-6">
      {/* Central node */}
      <span className="rounded-full bg-primary px-5 py-2 text-center font-display font-bold text-primary-foreground">
        {data.central}
      </span>

      {/* Branches */}
      <div className="grid w-full gap-3 sm:grid-cols-2">
        {data.branches.map((b, i) => (
          <div
            key={i}
            className={`rounded-xl border border-border border-l-4 bg-background/40 p-4 ${
              BRANCH_ACCENTS[i % BRANCH_ACCENTS.length]
            }`}
          >
            <p className="font-medium text-foreground">{b.label}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {b.children.map((c, ci) => (
                <li
                  key={ci}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
