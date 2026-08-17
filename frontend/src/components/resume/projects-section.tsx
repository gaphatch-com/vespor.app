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
import {
  useResumeProjects,
  useAddProject,
  useDeleteProject,
  type ResumeProject,
} from "@/features/resume/hooks/use-resume"

export function ProjectsSection() {
  const {
    data: rows,
    isPending,
    isError,
    degraded,
    refetch,
  } = useResumeProjects()
  const add = useAddProject()
  const del = useDeleteProject()
  const confirm = useConfirm()

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [techStack, setTechStack] = useState("")
  const [link, setLink] = useState("")

  async function submit() {
    if (!name.trim()) {
      toast.error("Name the project")
      return
    }
    try {
      await add.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        techStack: techStack
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        link: link.trim() || undefined,
      })
      setName("")
      setDescription("")
      setTechStack("")
      setLink("")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add project")
    }
  }

  async function remove(row: ResumeProject) {
    const ok = await confirm({
      title: "Remove this project?",
      description: `"${row.name}" will be removed.`,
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
    <Panel title="Projects" bodyClassName="p-4">
      <div className="flex flex-col gap-4">
        {isPending ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !rows?.length ? (
          <p className="text-sm text-muted-foreground">No projects added yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{r.name}</p>
                  {r.description ? (
                    <p className="text-xs text-muted-foreground">
                      {r.description}
                    </p>
                  ) : null}
                  {r.techStack.length > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {r.techStack.join(", ")}
                    </p>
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
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
          />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="One or two lines on what it does and your role"
            rows={2}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="Tech stack, comma-separated"
            />
            <Input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Link (optional)"
              type="url"
            />
          </div>
          <Button
            type="button"
            size="sm"
            className="self-start"
            disabled={add.isPending}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add project
          </Button>
        </div>
      </div>
    </Panel>
  )
}
