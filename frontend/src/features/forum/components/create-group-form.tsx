"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCreateGroup } from "@/features/forum/hooks/use-study-groups"

export function CreateGroupForm() {
  const create = useCreateGroup()
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  async function submit() {
    if (!name.trim()) {
      toast.error("Name the group")
      return
    }
    try {
      await create.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
      })
      setName("")
      setDescription("")
      toast.success("Group created")
    } catch {
      toast.error("Couldn't create group")
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Group name
        </label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. CS204 exam group"
        />
      </div>
      <div className="flex flex-2 flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Description (optional)
        </label>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What's this group for?"
        />
      </div>
      <Button
        type="button"
        className="pressable shrink-0"
        disabled={create.isPending || !name.trim()}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Create
      </Button>
    </div>
  )
}
