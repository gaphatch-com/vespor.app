"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useCreatePost } from "@/features/forum/hooks/use-forum"

export function AskQuestionForm() {
  const create = useCreatePost()
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")

  async function submit() {
    if (!title.trim() || !body.trim()) {
      toast.error("Add a title and a question")
      return
    }
    try {
      await create.mutateAsync({ title: title.trim(), body: body.trim() })
      setTitle("")
      setBody("")
      toast.success("Question posted")
    } catch {
      toast.error("Couldn't post. Try again.")
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Question title"
      />
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="What's the actual question? Add context — what you've tried, what's confusing."
        rows={3}
      />
      <Button
        type="button"
        className="pressable self-start"
        disabled={create.isPending || !title.trim() || !body.trim()}
        onClick={submit}
      >
        <Plus className="h-4 w-4" />
        Post question
      </Button>
    </div>
  )
}
