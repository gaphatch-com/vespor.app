"use client"

import { useCallback, useEffect, useState } from "react"
import { ShieldAlert } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"

type Report = {
  id: string
  reason: string
  detail: string | null
  createdAt: string
  reporter: string
  target: {
    kind: "post" | "reply" | "file"
    id?: string
    title?: string
    body?: string
    verified?: boolean
    hiddenAt?: string | null
  }
}

/**
 * The moderation queue. Before this page, /terms §8 claimed "we may remove
 * content or restrict accounts" and there was no way to do either.
 */
export default function ModerationPage() {
  const [reports, setReports] = useState<Report[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const res = await fetch("/api/admin/reports")
      if (!res.ok) throw new Error(String(res.status))
      setReports(await res.json())
    } catch {
      setFailed(true)
      setReports(null)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function act(reportId: string, action: "hide" | "dismiss" | "verify") {
    setBusy(reportId)
    try {
      const res = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, action }),
      })
      if (!res.ok) throw new Error(String(res.status))
      toast.success(
        action === "hide"
          ? "Hidden"
          : action === "verify"
            ? "Marked verified"
            : "Dismissed"
      )
      await load()
    } catch {
      toast.error("Couldn't apply that. Try again.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Open reports" bodyClassName="p-3">
        {failed ? (
          <ErrorCard onRetry={() => void load()} />
        ) : reports === null ? (
          <PageSkeleton rows={2} />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Nothing reported"
            description="Reports students file on posts, replies, and community files land here."
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {reports.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-2 rounded-lg border border-border p-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full border border-caution/40 bg-caution/10 px-2 py-0.5 text-caution">
                    {r.reason.toLowerCase().replace("_", " ")}
                  </span>
                  <span>{r.target.kind}</span>
                  <span>· reported by {r.reporter}</span>
                </div>

                <p className="text-sm font-medium text-foreground">
                  {r.target.title ?? "(no title)"}
                </p>
                {r.target.body ? (
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {r.target.body}
                  </p>
                ) : null}
                {r.detail ? (
                  <p className="text-xs italic text-muted-foreground">
                    &ldquo;{r.detail}&rdquo;
                  </p>
                ) : null}

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy === r.id}
                    onClick={() => void act(r.id, "dismiss")}
                  >
                    Dismiss
                  </Button>
                  {r.target.kind === "file" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy === r.id}
                      onClick={() => void act(r.id, "verify")}
                    >
                      Mark verified
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy === r.id}
                    onClick={() => void act(r.id, "hide")}
                  >
                    Hide content
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
