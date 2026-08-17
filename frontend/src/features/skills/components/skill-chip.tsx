"use client"

import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  useUpdateSkill,
  useDeleteSkill,
  SKILL_LEVELS,
  SKILL_LEVEL_LABELS,
  type SkillLevel,
  type Skill,
} from "@/features/skills/hooks/use-skills"

export function SkillChip({ skill }: { skill: Skill }) {
  const update = useUpdateSkill()
  const del = useDeleteSkill()
  const confirm = useConfirm()

  async function remove() {
    const ok = await confirm({
      title: "Remove this skill?",
      description: `"${skill.name}" will be removed from your log.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(skill.id)
    } catch {
      toast.error("Couldn't remove skill")
    }
  }

  return (
    <div className="panel group flex items-center gap-2 rounded-md py-1.5 pl-3 pr-2">
      <span className="text-sm font-medium text-foreground">{skill.name}</span>
      <Select
        value={skill.level}
        onValueChange={(v) =>
          update.mutate({ id: skill.id, level: v as SkillLevel })
        }
      >
        <SelectTrigger className="h-6 w-auto gap-1 border-none bg-transparent px-1.5 py-0 text-xs shadow-none focus:ring-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SKILL_LEVELS.map((l) => (
            <SelectItem key={l} value={l}>
              {SKILL_LEVEL_LABELS[l]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        type="button"
        onClick={remove}
        aria-label="Remove skill"
        className="shrink-0 rounded p-1 text-muted-foreground transition-opacity hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
