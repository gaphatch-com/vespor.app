"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { fmtMonth } from "@/features/resume/components/resume-pdf"
import {
  useResumeExperience,
  useAddExperience,
  useDeleteExperience,
  type ResumeExperience,
} from "@/features/resume/hooks/use-resume"

export function ExperienceSection() {
  const {
    data: rows,
    isPending,
    isError,
    degraded,
    refetch,
  } = useResumeExperience()
  const add = useAddExperience()
  const del = useDeleteExperience()
  const confirm = useConfirm()

  const [company, setCompany] = useState("")
  const [title, setTitle] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [current, setCurrent] = useState(false)
  const [bulletsText, setBulletsText] = useState("")

  async function submit() {
    if (!company.trim() || !title.trim()) {
      toast.error("Add a company and title")
      return
    }
    try {
      await add.mutateAsync({
        company: company.trim(),
        title: title.trim(),
        startDate: startDate || undefined,
        endDate: current ? undefined : endDate || undefined,
        current,
        bullets: bulletsText
          .split("\n")
          .map((b) => b.trim())
          .filter(Boolean),
      })
      setCompany("")
      setTitle("")
      setStartDate("")
      setEndDate("")
      setCurrent(false)
      setBulletsText("")
    } catch {
      toast.error("Couldn't add experience")
    }
  }

  async function remove(row: ResumeExperience) {
    const ok = await confirm({
      title: "Remove this entry?",
      description: `"${row.title} at ${row.company}" will be removed.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(row.id)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <Panel title="Experience" bodyClassName="p-4">
      <div className="flex flex-col gap-4">
        {isPending ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !rows?.length ? (
          <p className="text-sm text-muted-foreground">
            No experience added yet — internships count.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((r) => (
              <li
                key={r.id}
                className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {r.title} · {r.company}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {fmtMonth(r.startDate)} –{" "}
                    {r.current ? "Present" : fmtMonth(r.endDate)}
                  </p>
                  {r.bullets.length > 0 ? (
                    <ul className="mt-1 list-disc pl-4">
                      {r.bullets.map((b, i) => (
                        <li key={i} className="text-xs text-muted-foreground">
                          {b}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  aria-label="Remove"
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company"
            />
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title, e.g. SWE Intern"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              value={endDate}
              disabled={current}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={current}
              onChange={(e) => setCurrent(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            I currently work here
          </label>
          <Textarea
            value={bulletsText}
            onChange={(e) => setBulletsText(e.target.value)}
            placeholder={
              "One bullet per line, e.g.\nBuilt X that improved Y by Z%\nShipped A used by B users"
            }
            rows={3}
          />
          <Button
            type="button"
            size="sm"
            className="self-start"
            disabled={add.isPending}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add experience
          </Button>
        </div>
      </div>
    </Panel>
  )
}
