"use client"

import { useState } from "react"
import { Plus, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { SkillChip } from "@/features/skills/components/skill-chip"
import {
  useSkills,
  useCreateSkill,
  SKILL_LEVEL_LABELS,
  type SkillLevel,
} from "@/features/skills/hooks/use-skills"

// Best first: what you'd lead a resume bullet with, not creation order.
const LEVEL_ORDER: SkillLevel[] = [
  "EXPERT",
  "ADVANCED",
  "INTERMEDIATE",
  "BEGINNER",
]

export function SkillsPanel() {
  const { data: skills, isPending, isError, degraded, refetch } = useSkills()
  const create = useCreateSkill()
  const [name, setName] = useState("")

  async function submit() {
    if (!name.trim()) return
    try {
      await create.mutateAsync({ name: name.trim() })
      setName("")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add skill")
    }
  }

  return (
    <Panel
      title="Skills"
      headerRight={<Sparkles className="h-4 w-4 text-muted-foreground" />}
      bodyClassName="p-4"
    >
      <div className="flex flex-col gap-4">
        {isPending ? (
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-32 rounded-md" />
          </div>
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !skills?.length ? (
          <p className="text-sm text-muted-foreground">
            No skills logged yet — add the ones you&apos;d put on a resume.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {LEVEL_ORDER.map((level) => {
              const rows = skills.filter((s) => s.level === level)
              if (rows.length === 0) return null
              return (
                <div key={level} className="flex flex-col gap-1.5">
                  <p className="label-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    {SKILL_LEVEL_LABELS[level]}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {rows.map((s) => (
                      <SkillChip key={s.id} skill={s} />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="e.g. Python, Figma, Public speaking"
          />
          <Button
            type="button"
            className="pressable shrink-0"
            disabled={create.isPending || !name.trim()}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>
      </div>
    </Panel>
  )
}
