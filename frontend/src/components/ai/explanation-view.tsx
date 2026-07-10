"use client"

import { Lightbulb } from "lucide-react"
import type { Explanation } from "@/hooks/use-ai"

export function ExplanationView({ data }: { data: Explanation }) {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6">
      <div>
        <h3 className="font-display text-xl font-extrabold tracking-tight text-foreground">
          {data.title}
        </h3>
        <p className="mt-1 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
          {data.summary}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {data.sections.map((s, i) => (
          <div key={i}>
            <p className="font-medium text-foreground">{s.heading}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{s.body}</p>
          </div>
        ))}
      </div>

      {data.analogy ? (
        <div className="flex gap-3 rounded-xl border border-border bg-background/40 p-4">
          <Lightbulb className="h-5 w-5 shrink-0 text-secondary" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Think of it like
            </p>
            <p className="mt-0.5 text-sm text-foreground">{data.analogy}</p>
          </div>
        </div>
      ) : null}

      {data.keyTerms?.length ? (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Key terms
          </p>
          <dl className="flex flex-col gap-2">
            {data.keyTerms.map((t, i) => (
              <div key={i} className="text-sm">
                <dt className="inline font-medium text-foreground">
                  {t.term}:{" "}
                </dt>
                <dd className="inline text-muted-foreground">{t.definition}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  )
}
